-- migrate:up

-- =====================================================================
-- Kost booking system: PostgreSQL schema (MVP)
-- Baseline migration generated from db/archive/kost_schema.sql.
-- Needs PostgreSQL 13+ (gen_random_uuid) and the btree_gist extension.
-- Changes vs the source: BEGIN/COMMIT removed (dbmate runs each migration
-- in its own transaction); all DDL is unchanged.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ---------- Enums ----------
CREATE TYPE user_role      AS ENUM ('owner', 'tenant');
CREATE TYPE lease_status   AS ENUM ('pending', 'confirmed', 'active', 'ended', 'expired', 'cancelled');
CREATE TYPE invoice_type   AS ENUM ('deposit', 'rent');
CREATE TYPE invoice_status AS ENUM ('unpaid', 'overdue', 'paid', 'void');
CREATE TYPE payment_status AS ENUM ('submitted', 'verified', 'rejected');

-- ---------- users ----------
CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text        NOT NULL,
  email         text        NOT NULL,
  password_hash text,                              -- NULL if the user only logs in via OAuth
  phone         text,
  role          user_role   NOT NULL DEFAULT 'tenant',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));   -- case-insensitive unique

-- ---------- properties (one kost building) ----------
CREATE TABLE properties (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   uuid        NOT NULL REFERENCES users (id),
  name       text        NOT NULL,
  address    text        NOT NULL,
  timezone   text        NOT NULL DEFAULT 'Asia/Jakarta',   -- used for due dates and "today"
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX properties_owner_id_idx ON properties (owner_id);

-- ---------- rooms ----------
-- Occupancy is NOT stored here: it is derived from leases.
-- is_active = false means "not for rent right now" (renovation, retired).
CREATE TABLE rooms (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   uuid        NOT NULL REFERENCES properties (id),
  number        text        NOT NULL,
  monthly_price bigint      NOT NULL CHECK (monthly_price > 0),   -- whole rupiah, never float
  is_active     boolean     NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, number)
);

-- ---------- leases ----------
-- A booking is a lease in status 'pending'. The same row then moves through:
--   pending -> confirmed -> active -> ended
--   pending -> expired | cancelled        confirmed -> cancelled
-- price / deposit are snapshots, so later price changes on rooms do not rewrite history.
-- period is [move_in, move_out); leave the upper bound open (NULL) until check-out.
CREATE TABLE leases (
  id              uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         uuid         NOT NULL REFERENCES rooms (id),
  tenant_id       uuid         NOT NULL REFERENCES users (id),
  period          daterange    NOT NULL,
  status          lease_status NOT NULL DEFAULT 'pending',
  monthly_price   bigint       NOT NULL CHECK (monthly_price > 0),
  deposit_amount  bigint       NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  hold_expires_at timestamptz,
  created_at      timestamptz  NOT NULL DEFAULT now(),

  CONSTRAINT leases_period_valid
    CHECK (NOT isempty(period) AND NOT lower_inf(period)),

  -- A pending booking must carry a deadline; a job flips it to 'expired' afterwards.
  CONSTRAINT leases_pending_has_hold
    CHECK (status <> 'pending' OR hold_expires_at IS NOT NULL),

  -- No double-booking: one room cannot have two overlapping live leases.
  -- Violations raise SQLSTATE 23P01 (exclusion_violation); map it to HTTP 409.
  CONSTRAINT leases_no_overlap
    EXCLUDE USING gist (room_id WITH =, period WITH &&)
    WHERE (status IN ('pending', 'confirmed', 'active'))
);
CREATE INDEX leases_tenant_id_idx    ON leases (tenant_id);
CREATE INDEX leases_pending_hold_idx ON leases (hold_expires_at) WHERE status = 'pending';

-- ---------- invoices ----------
-- deposit: billing_month is NULL.  rent: billing_month is the first day of the month.
CREATE TABLE invoices (
  id            uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id      uuid           NOT NULL REFERENCES leases (id),
  type          invoice_type   NOT NULL,
  billing_month date,
  due_date      date           NOT NULL,
  amount        bigint         NOT NULL CHECK (amount > 0),
  status        invoice_status NOT NULL DEFAULT 'unpaid',
  created_at    timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT invoices_month_matches_type
    CHECK ((type = 'rent') = (billing_month IS NOT NULL)),
  CONSTRAINT invoices_month_is_first_day
    CHECK (billing_month IS NULL OR EXTRACT(day FROM billing_month) = 1)
);

-- Idempotent billing: the monthly job can be re-run safely with
--   INSERT ... ON CONFLICT (lease_id, billing_month) WHERE type = 'rent' DO NOTHING
CREATE UNIQUE INDEX invoices_one_rent_per_month ON invoices (lease_id, billing_month) WHERE type = 'rent';
CREATE UNIQUE INDEX invoices_one_deposit        ON invoices (lease_id)                WHERE type = 'deposit';
CREATE INDEX invoices_open_due_idx ON invoices (status, due_date) WHERE status IN ('unpaid', 'overdue');

-- ---------- payments ----------
-- One invoice can have several payments (e.g. a rejected proof, then a new upload).
-- verified_by / verified_at are filled on both 'verified' and 'rejected'.
CREATE TABLE payments (
  id            uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id    uuid           NOT NULL REFERENCES invoices (id),
  amount        bigint         NOT NULL CHECK (amount > 0),
  proof_key     text           NOT NULL,            -- S3 object key of the transfer proof
  status        payment_status NOT NULL DEFAULT 'submitted',
  submitted_at  timestamptz    NOT NULL DEFAULT now(),
  verified_by   uuid           REFERENCES users (id),
  verified_at   timestamptz,
  reject_reason text,

  CONSTRAINT payments_review_consistent CHECK (
    (status = 'submitted' AND verified_by IS NULL AND verified_at IS NULL)
    OR (status IN ('verified', 'rejected') AND verified_by IS NOT NULL AND verified_at IS NOT NULL)
  )
);
CREATE INDEX payments_invoice_id_idx ON payments (invoice_id);
CREATE INDEX payments_submitted_idx  ON payments (submitted_at) WHERE status = 'submitted';

-- ---------- reminder_logs (optional) ----------
-- The primary key makes "send each reminder once" safe to retry.
-- kind examples: 'due_minus_3', 'due_day', 'overdue_plus_3'
CREATE TABLE reminder_logs (
  invoice_id uuid        NOT NULL REFERENCES invoices (id),
  kind       text        NOT NULL,
  sent_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (invoice_id, kind)
);

-- Note: migrate:down is intentionally empty. Rolling back the baseline would
-- not drop the tables; to start over in development, run: dbmate drop, then dbmate up.

-- migrate:down
