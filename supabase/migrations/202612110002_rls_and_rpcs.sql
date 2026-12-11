-- Phase 2: Row-Level Security Policies & Atomic Draw RPCs

-- Helper functions for RBAC (read from operator_profiles, never user_metadata)
create or replace function public.is_active_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.operator_profiles op
    where op.user_id = (select auth.uid())
      and op.is_active = true
      and op.role in ('admin', 'operator')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.operator_profiles op
    where op.user_id = (select auth.uid())
      and op.is_active = true
      and op.role = 'admin'
  );
$$;

revoke all on function public.is_active_operator() from public;
grant execute on function public.is_active_operator() to authenticated;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Enable RLS on all tables
alter table public.events enable row level security;
alter table public.operator_profiles enable row level security;
alter table public.participants enable row level security;
alter table public.prizes enable row level security;
alter table public.draw_sessions enable row level security;
alter table public.winners enable row level security;
alter table public.audit_logs enable row level security;
alter table public.stage_states enable row level security;

-- Grant schema/table access for Data API (RLS enforces row-level access)
grant select on public.stage_states to anon, authenticated;
grant insert, update, delete on public.stage_states to authenticated;
grant select, insert, update, delete on public.events, public.participants, public.prizes, public.draw_sessions, public.winners, public.audit_logs, public.operator_profiles to authenticated;

-- 1. stage_states: public read-only safe display fields; operators can update
drop policy if exists "stage_states_public_read" on public.stage_states;
create policy "stage_states_public_read"
  on public.stage_states for select
  to anon, authenticated
  using (true);

drop policy if exists "stage_states_operator_write" on public.stage_states;
create policy "stage_states_operator_write"
  on public.stage_states for all
  to authenticated
  using (public.is_active_operator())
  with check (public.is_active_operator());

-- 2. operator_profiles: users see own profile; admins manage all
drop policy if exists "operator_profiles_select" on public.operator_profiles;
create policy "operator_profiles_select"
  on public.operator_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "operator_profiles_admin_write" on public.operator_profiles;
create policy "operator_profiles_admin_write"
  on public.operator_profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. events: operators read; admins manage
drop policy if exists "events_operator_select" on public.events;
create policy "events_operator_select"
  on public.events for select
  to authenticated
  using (public.is_active_operator());

drop policy if exists "events_admin_write" on public.events;
create policy "events_admin_write"
  on public.events for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. participants: active operators full CRUD
drop policy if exists "participants_operator_all" on public.participants;
create policy "participants_operator_all"
  on public.participants for all
  to authenticated
  using (public.is_active_operator())
  with check (public.is_active_operator());

-- 5. prizes: active operators full CRUD
drop policy if exists "prizes_operator_all" on public.prizes;
create policy "prizes_operator_all"
  on public.prizes for all
  to authenticated
  using (public.is_active_operator())
  with check (public.is_active_operator());

-- 6. draw_sessions: active operators read & write
drop policy if exists "draw_sessions_operator_all" on public.draw_sessions;
create policy "draw_sessions_operator_all"
  on public.draw_sessions for all
  to authenticated
  using (public.is_active_operator())
  with check (public.is_active_operator());

-- 7. winners: active operators read & write (audited reversals via RPC)
drop policy if exists "winners_operator_all" on public.winners;
create policy "winners_operator_all"
  on public.winners for all
  to authenticated
  using (public.is_active_operator())
  with check (public.is_active_operator());

-- 8. audit_logs: active operators can read and append; no updates/deletes
drop policy if exists "audit_logs_operator_select" on public.audit_logs;
create policy "audit_logs_operator_select"
  on public.audit_logs for select
  to authenticated
  using (public.is_active_operator());

drop policy if exists "audit_logs_operator_insert" on public.audit_logs;
create policy "audit_logs_operator_insert"
  on public.audit_logs for insert
  to authenticated
  with check (public.is_active_operator());

-- ============================================================================
-- Atomic Server-Side RPC: Prepare Draw Session (Random or Predetermined)
-- ============================================================================
create or replace function public.prepare_draw_session(
  p_event_id uuid,
  p_prize_id uuid,
  p_mode text,
  p_predetermined_participant_id uuid default null
)
returns public.draw_sessions
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.events;
  v_prize public.prizes;
  v_no_repeat boolean;
  v_eligible_count integer;
  v_selected_id uuid;
  v_session public.draw_sessions;
begin
  if v_uid is null or not public.is_active_operator() then
    raise exception 'Unauthorized operator';
  end if;

  if p_mode not in ('random', 'predetermined') then
    raise exception 'Invalid draw mode: %', p_mode;
  end if;

  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_prize from public.prizes where id = p_prize_id and event_id = p_event_id for update;
  if not found then
    raise exception 'Prize not found for event';
  end if;

  v_no_repeat := coalesce((v_event.settings->>'no_repeat_winners')::boolean, true);

  -- Count eligible participants
  select count(*)
  into v_eligible_count
  from public.participants p
  where p.event_id = p_event_id
    and (
      not v_no_repeat
      or not exists (
        select 1 from public.winners w
        where w.event_id = p_event_id
          and w.participant_id = p.id
          and w.status = 'confirmed'
      )
    );

  if v_eligible_count = 0 then
    raise exception 'No eligible participants remaining';
  end if;

  if p_mode = 'predetermined' then
    if p_predetermined_participant_id is null then
      raise exception 'Predetermined mode requires a participant selection';
    end if;

    select p.id
    into v_selected_id
    from public.participants p
    where p.id = p_predetermined_participant_id
      and p.event_id = p_event_id
      and (
        not v_no_repeat
        or not exists (
          select 1 from public.winners w
          where w.event_id = p_event_id
            and w.participant_id = p.id
            and w.status = 'confirmed'
        )
      );

    if v_selected_id is null then
      raise exception 'Selected participant is not eligible';
    end if;
  else
    -- Server-side random selection
    select p.id
    into v_selected_id
    from public.participants p
    where p.event_id = p_event_id
      and (
        not v_no_repeat
        or not exists (
          select 1 from public.winners w
          where w.event_id = p_event_id
            and w.participant_id = p.id
            and w.status = 'confirmed'
        )
      )
    order by random()
    limit 1;
  end if;

  insert into public.draw_sessions (
    event_id, prize_id, mode, status, selected_participant_id, eligible_count, operator_id
  )
  values (
    p_event_id, p_prize_id, p_mode, 'prepared', v_selected_id, v_eligible_count, v_uid
  )
  returning * into v_session;

  -- Update public-safe stage_states to prize_intro
  update public.stage_states
  set
    version = version + 1,
    state = 'prize_intro',
    prize_name = v_prize.name,
    prize_description = v_prize.description,
    prize_image_url = v_prize.image_path,
    ticket_number = null,
    winner_name = null,
    method_label = case when p_mode = 'predetermined' then 'ADMIN-SELECTED' else 'RANDOM' end,
    updated_at = now()
  where event_id = p_event_id;

  insert into public.audit_logs (event_id, actor_id, action, entity_type, entity_id, after_data)
  values (
    p_event_id,
    v_uid,
    'PREPARE_DRAW',
    'draw_session',
    v_session.id,
    jsonb_build_object(
      'prize_id', p_prize_id,
      'mode', p_mode,
      'eligible_count', v_eligible_count
    )
  );

  return v_session;
end;
$$;

-- ============================================================================
-- Atomic Server-Side RPC: Confirm Draw Winner
-- ============================================================================
create or replace function public.confirm_draw_winner(p_draw_session_id uuid)
returns public.winners
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.draw_sessions;
  v_prize public.prizes;
  v_participant public.participants;
  v_winner public.winners;
  v_confirmed_count integer;
begin
  if v_uid is null or not public.is_active_operator() then
    raise exception 'Unauthorized operator';
  end if;

  select * into v_session
  from public.draw_sessions
  where id = p_draw_session_id
  for update;

  if not found then
    raise exception 'Draw session not found';
  end if;

  if v_session.status <> 'revealed' then
    raise exception 'Draw session must be in revealed state before confirmation (current: %)', v_session.status;
  end if;

  select * into v_prize from public.prizes where id = v_session.prize_id for update;
  select * into v_participant from public.participants where id = v_session.selected_participant_id;

  update public.draw_sessions
  set status = 'confirmed', confirmed_at = now()
  where id = v_session.id;

  insert into public.winners (
    event_id, draw_session_id, prize_id, participant_id, method, status, confirmed_by
  )
  values (
    v_session.event_id,
    v_session.id,
    v_session.prize_id,
    v_session.selected_participant_id,
    v_session.mode,
    'confirmed',
    v_uid
  )
  returning * into v_winner;

  select count(*) into v_confirmed_count
  from public.winners
  where prize_id = v_prize.id and status = 'confirmed';

  if v_confirmed_count >= v_prize.winner_quota then
    update public.prizes set status = 'completed' where id = v_prize.id;
  end if;

  update public.stage_states
  set
    version = version + 1,
    state = 'winner_confirmed',
    prize_name = v_prize.name,
    ticket_number = v_participant.ticket_number,
    winner_name = v_participant.full_name,
    method_label = case when v_session.mode = 'predetermined' then 'ADMIN-SELECTED' else 'RANDOM' end,
    updated_at = now()
  where event_id = v_session.event_id;

  insert into public.audit_logs (event_id, actor_id, action, entity_type, entity_id, after_data)
  values (
    v_session.event_id,
    v_uid,
    'CONFIRM_WINNER',
    'winner',
    v_winner.id,
    jsonb_build_object(
      'ticket_number', v_participant.ticket_number,
      'method', v_session.mode,
      'prize_id', v_prize.id
    )
  );

  return v_winner;
end;
$$;
