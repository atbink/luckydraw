-- Phase 2: Initial Database Schema for Dual-Screen Luxury Event Lucky Draw
-- Run via Supabase SQL Editor or `supabase db push`

create extension if not exists pgcrypto;

-- 1. Events (internal metadata & rules; event name is never exposed on Stage Display)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  event_code text not null unique,
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  settings jsonb not null default jsonb_build_object(
    'no_repeat_winners', true,
    'clean_stage_default', false,
    'standby_headline', 'BERSIAP UNTUK PENGUNDIAN',
    'standby_subheadline', 'Malam Puncak Undian Berhadiah',
    'enable_stage_audio', true
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Operator & Admin Profiles (linked to auth.users; role never read from user_metadata)
create table if not exists public.operator_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'operator' check (role in ('admin', 'operator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Participants (contact metadata stays private in Admin; never published to Stage)
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  ticket_number text not null,
  full_name text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint participants_event_ticket_unique unique (event_id, ticket_number)
);

-- 4. Prizes
create table if not exists public.prizes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  description text,
  image_path text,
  winner_quota integer not null default 1 check (winner_quota > 0),
  display_order integer not null default 1,
  status text not null default 'active' check (status in ('active', 'completed', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Draw Sessions (separates winner selection from visual stage animation)
create table if not exists public.draw_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  prize_id uuid not null references public.prizes(id) on delete restrict,
  mode text not null check (mode in ('random', 'predetermined')),
  status text not null default 'prepared' check (status in ('prepared', 'spinning', 'revealed', 'confirmed', 'cancelled')),
  selected_participant_id uuid references public.participants(id) on delete restrict,
  eligible_count integer not null default 0 check (eligible_count >= 0),
  operator_id uuid not null references auth.users(id) on delete restrict,
  prepared_at timestamptz not null default now(),
  revealed_at timestamptz,
  confirmed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);

-- 6. Winners
create table if not exists public.winners (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  draw_session_id uuid not null unique references public.draw_sessions(id) on delete restrict,
  prize_id uuid not null references public.prizes(id) on delete restrict,
  participant_id uuid not null references public.participants(id) on delete restrict,
  method text not null check (method in ('random', 'predetermined')),
  status text not null default 'confirmed' check (status in ('confirmed', 'reversed')),
  confirmed_by uuid not null references auth.users(id) on delete restrict,
  confirmed_at timestamptz not null default now(),
  reversal_reason text
);

-- 7. Audit Logs (immutable operational trail)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);

-- 8. Public-Safe Stage State (only safe display fields; never contains email/phone/notes)
create table if not exists public.stage_states (
  event_id uuid primary key references public.events(id) on delete cascade,
  event_code text not null unique,
  version bigint not null default 1,
  state text not null default 'standby' check (
    state in ('standby', 'prize_intro', 'spinning', 'winner_revealed', 'winner_confirmed', 'cancelled')
  ),
  prize_name text not null default '',
  prize_description text,
  prize_image_url text,
  ticket_number text,
  winner_name text,
  method_label text check (method_label in ('RANDOM', 'ADMIN-SELECTED')),
  standby_headline text not null default 'BERSIAP UNTUK PENGUNDIAN',
  standby_subheadline text not null default 'Malam Puncak Undian Berhadiah',
  clean_stage boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Indexes for lookups, search, filtering, and concurrency
create index if not exists idx_events_event_code on public.events (event_code);
create index if not exists idx_participants_event_ticket on public.participants (event_id, ticket_number);
create index if not exists idx_participants_event_name on public.participants (event_id, full_name);
create index if not exists idx_prizes_event_order on public.prizes (event_id, display_order);
create index if not exists idx_draw_sessions_event_status on public.draw_sessions (event_id, status);
create index if not exists idx_winners_event_status on public.winners (event_id, status);
create index if not exists idx_winners_prize_status on public.winners (prize_id, status);
create index if not exists idx_winners_participant_status on public.winners (event_id, participant_id, status);
create index if not exists idx_audit_logs_event_created on public.audit_logs (event_id, created_at desc);

-- Prevent more than one in-flight (unconfirmed/uncancelled) draw session per event
create unique index if not exists idx_draw_sessions_single_inflight
  on public.draw_sessions (event_id)
  where status in ('prepared', 'spinning', 'revealed');

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

drop trigger if exists trg_operator_profiles_updated_at on public.operator_profiles;
create trigger trg_operator_profiles_updated_at
  before update on public.operator_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_participants_updated_at on public.participants;
create trigger trg_participants_updated_at
  before update on public.participants
  for each row execute function public.set_updated_at();

drop trigger if exists trg_prizes_updated_at on public.prizes;
create trigger trg_prizes_updated_at
  before update on public.prizes
  for each row execute function public.set_updated_at();

-- Enable Supabase Realtime for public stage_states table
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'stage_states'
  ) then
    alter publication supabase_realtime add table public.stage_states;
  end if;
end $$;
