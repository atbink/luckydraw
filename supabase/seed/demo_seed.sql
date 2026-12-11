-- OPTIONAL DEMO SEED DATA (Separated from production migrations)
-- Do NOT execute this file in production unless demo data is intentionally desired.

insert into public.events (id, name, event_code, status)
values (
  '11111111-1111-4111-8111-111111111111',
  'Grand Gala Night 2026 (Demo)',
  'GALA-2026',
  'active'
)
on conflict (event_code) do nothing;

insert into public.stage_states (
  event_id, event_code, version, state, standby_headline, standby_subheadline
)
values (
  '11111111-1111-4111-8111-111111111111',
  'GALA-2026',
  1,
  'standby',
  'BERSIAP UNTUK PENGUNDIAN',
  'Malam Puncak Undian Berhadiah'
)
on conflict (event_code) do nothing;

insert into public.prizes (event_id, name, description, winner_quota, display_order, status)
values
  ('11111111-1111-4111-8111-111111111111', 'Grand Prize — Trip to Japan (2 Pax)', 'Paket wisata eksklusif 7 hari Tokyo & Kyoto dengan akomodasi bintang 5.', 1, 1, 'active'),
  ('11111111-1111-4111-8111-111111111111', 'First Prize — Luxury Swiss Timepiece', 'Jam tangan otomatis edisi terbatas dengan sertifikat resmi.', 1, 2, 'active'),
  ('11111111-1111-4111-8111-111111111111', 'Second Prize — MacBook Pro 16-inch', 'Perangkat komputasi flagship dengan garansi resmi internasional.', 2, 3, 'active')
on conflict do nothing;

insert into public.participants (event_id, ticket_number, full_name, metadata)
values
  ('11111111-1111-4111-8111-111111111111', '0875', 'Rizky Pratama', '{"table":"VIP A-01"}'::jsonb),
  ('11111111-1111-4111-8111-111111111111', '0342', 'Nadine Aulia', '{"table":"VIP A-04"}'::jsonb),
  ('11111111-1111-4111-8111-111111111111', '0198', 'Budi Santoso', '{"table":"Table B-12"}'::jsonb),
  ('11111111-1111-4111-8111-111111111111', '0117', 'Sinta Lestari', '{"table":"Table B-05"}'::jsonb),
  ('11111111-1111-4111-8111-111111111111', '0099', 'Andi Pramono', '{"table":"Table C-02"}'::jsonb)
on conflict (event_id, ticket_number) do nothing;
