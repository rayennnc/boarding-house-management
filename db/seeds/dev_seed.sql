-- Dev seed for the kost booking system. For local development only, never for production.
--
-- Safe to run again: every row has a fixed id and is inserted with ON CONFLICT DO NOTHING,
-- so a second run changes nothing. Lease dates are relative to the day of the first run;
-- to start over with fresh dates, recreate the database volume.
--
-- Run it from the repository root, with the db service up and the migrations applied:
--   Get-Content db/seeds/dev_seed.sql -Raw | docker compose exec -T db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 -f -'
--
-- It creates one property with six rooms, in the states the public room list must tell apart:
--   A1  free
--   A2  occupied now (active lease)
--   A3  booked for later (confirmed lease)
--   A4  on hold (pending lease, hold not yet expired)
--   A5  free again (its last lease has ended)
--   A6  inactive, never listed
-- The two users have no password, so nobody can sign in as them.

BEGIN;

INSERT INTO users (id, name, email, role) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Seed Owner',  'seed-owner@example.com',  'owner'),
  ('00000000-0000-4000-8000-000000000002', 'Seed Tenant', 'seed-tenant@example.com', 'tenant')
ON CONFLICT DO NOTHING;

INSERT INTO properties (id, owner_id, name, address) VALUES
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'Kost Contoh', 'Jl. Contoh No. 1')
ON CONFLICT DO NOTHING;

INSERT INTO rooms (id, property_id, number, monthly_price, is_active) VALUES
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000a1', 'A1', 1500000, true),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000a1', 'A2', 1500000, true),
  ('00000000-0000-4000-8000-0000000000b3', '00000000-0000-4000-8000-0000000000a1', 'A3', 1750000, true),
  ('00000000-0000-4000-8000-0000000000b4', '00000000-0000-4000-8000-0000000000a1', 'A4', 1750000, true),
  ('00000000-0000-4000-8000-0000000000b5', '00000000-0000-4000-8000-0000000000a1', 'A5', 2000000, true),
  ('00000000-0000-4000-8000-0000000000b6', '00000000-0000-4000-8000-0000000000a1', 'A6', 2000000, false)
ON CONFLICT DO NOTHING;

-- Price and deposit are snapshots of the room price, as in a real booking.
INSERT INTO leases (id, room_id, tenant_id, period, status, monthly_price, deposit_amount, hold_expires_at) VALUES
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-000000000002',
   daterange(current_date - 45, NULL, '[)'), 'active',    1500000, 1500000, NULL),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-0000000000b3', '00000000-0000-4000-8000-000000000002',
   daterange(current_date + 20, NULL, '[)'), 'confirmed', 1750000, 1750000, NULL),
  ('00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-0000000000b4', '00000000-0000-4000-8000-000000000002',
   daterange(current_date + 10, NULL, '[)'), 'pending',   1750000, 1750000, now() + interval '12 hours'),
  ('00000000-0000-4000-8000-0000000000c4', '00000000-0000-4000-8000-0000000000b5', '00000000-0000-4000-8000-000000000002',
   daterange(current_date - 90, current_date - 30, '[)'), 'ended', 2000000, 2000000, NULL)
ON CONFLICT DO NOTHING;

COMMIT;
