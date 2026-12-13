\restrict dbmate

-- Dumped from database version 18.7 (Debian 18.7-1.pgdg13+5)
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: invoice_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.invoice_status AS ENUM (
    'unpaid',
    'overdue',
    'paid',
    'void'
);


--
-- Name: invoice_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.invoice_type AS ENUM (
    'deposit',
    'rent'
);


--
-- Name: lease_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.lease_status AS ENUM (
    'pending',
    'confirmed',
    'active',
    'ended',
    'expired',
    'cancelled'
);


--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_status AS ENUM (
    'submitted',
    'verified',
    'rejected'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'owner',
    'tenant'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lease_id uuid NOT NULL,
    type public.invoice_type NOT NULL,
    billing_month date,
    due_date date NOT NULL,
    amount bigint NOT NULL,
    status public.invoice_status DEFAULT 'unpaid'::public.invoice_status NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT invoices_amount_check CHECK ((amount > 0)),
    CONSTRAINT invoices_month_is_first_day CHECK (((billing_month IS NULL) OR (EXTRACT(day FROM billing_month) = (1)::numeric))),
    CONSTRAINT invoices_month_matches_type CHECK (((type = 'rent'::public.invoice_type) = (billing_month IS NOT NULL)))
);
ALTER TABLE ONLY public.invoices ALTER COLUMN id SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN lease_id SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN type SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN billing_month SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN due_date SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN amount SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN status SET (pg_attver=31402552);
ALTER TABLE ONLY public.invoices ALTER COLUMN created_at SET (pg_attver=31402552);


--
-- Name: leases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    room_id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    period daterange NOT NULL,
    status public.lease_status DEFAULT 'pending'::public.lease_status NOT NULL,
    monthly_price bigint NOT NULL,
    deposit_amount bigint DEFAULT 0 NOT NULL,
    hold_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT leases_deposit_amount_check CHECK ((deposit_amount >= 0)),
    CONSTRAINT leases_monthly_price_check CHECK ((monthly_price > 0)),
    CONSTRAINT leases_pending_has_hold CHECK (((status <> 'pending'::public.lease_status) OR (hold_expires_at IS NOT NULL))),
    CONSTRAINT leases_period_valid CHECK (((NOT isempty(period)) AND (NOT lower_inf(period))))
);
ALTER TABLE ONLY public.leases ALTER COLUMN id SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN room_id SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN tenant_id SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN period SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN status SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN monthly_price SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN deposit_amount SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN hold_expires_at SET (pg_attver=31306888);
ALTER TABLE ONLY public.leases ALTER COLUMN created_at SET (pg_attver=31306888);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_id uuid NOT NULL,
    amount bigint NOT NULL,
    proof_key text NOT NULL,
    status public.payment_status DEFAULT 'submitted'::public.payment_status NOT NULL,
    submitted_at timestamp with time zone DEFAULT now() NOT NULL,
    verified_by uuid,
    verified_at timestamp with time zone,
    reject_reason text,
    CONSTRAINT payments_amount_check CHECK ((amount > 0)),
    CONSTRAINT payments_review_consistent CHECK ((((status = 'submitted'::public.payment_status) AND (verified_by IS NULL) AND (verified_at IS NULL)) OR ((status = ANY (ARRAY['verified'::public.payment_status, 'rejected'::public.payment_status])) AND (verified_by IS NOT NULL) AND (verified_at IS NOT NULL))))
);
ALTER TABLE ONLY public.payments ALTER COLUMN id SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN invoice_id SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN amount SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN proof_key SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN status SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN submitted_at SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN verified_by SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN verified_at SET (pg_attver=31452904);
ALTER TABLE ONLY public.payments ALTER COLUMN reject_reason SET (pg_attver=31452904);


--
-- Name: properties; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.properties (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    name text NOT NULL,
    address text NOT NULL,
    timezone text DEFAULT 'Asia/Jakarta'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.properties ALTER COLUMN id SET (pg_attver=31244808);
ALTER TABLE ONLY public.properties ALTER COLUMN owner_id SET (pg_attver=31244808);
ALTER TABLE ONLY public.properties ALTER COLUMN name SET (pg_attver=31244808);
ALTER TABLE ONLY public.properties ALTER COLUMN address SET (pg_attver=31244808);
ALTER TABLE ONLY public.properties ALTER COLUMN timezone SET (pg_attver=31244808);
ALTER TABLE ONLY public.properties ALTER COLUMN created_at SET (pg_attver=31244808);


--
-- Name: reminder_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reminder_logs (
    invoice_id uuid NOT NULL,
    kind text NOT NULL,
    sent_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.reminder_logs ALTER COLUMN invoice_id SET (pg_attver=31494568);
ALTER TABLE ONLY public.reminder_logs ALTER COLUMN kind SET (pg_attver=31494568);
ALTER TABLE ONLY public.reminder_logs ALTER COLUMN sent_at SET (pg_attver=31494568);


--
-- Name: rooms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rooms (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    property_id uuid NOT NULL,
    number text NOT NULL,
    monthly_price bigint NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT rooms_monthly_price_check CHECK ((monthly_price > 0))
);
ALTER TABLE ONLY public.rooms ALTER COLUMN id SET (pg_attver=31271840);
ALTER TABLE ONLY public.rooms ALTER COLUMN property_id SET (pg_attver=31271840);
ALTER TABLE ONLY public.rooms ALTER COLUMN number SET (pg_attver=31271840);
ALTER TABLE ONLY public.rooms ALTER COLUMN monthly_price SET (pg_attver=31271840);
ALTER TABLE ONLY public.rooms ALTER COLUMN is_active SET (pg_attver=31271840);
ALTER TABLE ONLY public.rooms ALTER COLUMN created_at SET (pg_attver=31271840);


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);
ALTER TABLE ONLY public.schema_migrations ALTER COLUMN version SET (pg_attver=29540336);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text,
    phone text,
    role public.user_role DEFAULT 'tenant'::public.user_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.users ALTER COLUMN id SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN name SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN email SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN password_hash SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN phone SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN role SET (pg_attver=31191424);
ALTER TABLE ONLY public.users ALTER COLUMN created_at SET (pg_attver=31191424);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: leases leases_no_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leases
    ADD CONSTRAINT leases_no_overlap EXCLUDE USING gist (room_id WITH =, period WITH &&) WHERE ((status = ANY (ARRAY['pending'::public.lease_status, 'confirmed'::public.lease_status, 'active'::public.lease_status])));


--
-- Name: leases leases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leases
    ADD CONSTRAINT leases_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: properties properties_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties
    ADD CONSTRAINT properties_pkey PRIMARY KEY (id);


--
-- Name: reminder_logs reminder_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_logs
    ADD CONSTRAINT reminder_logs_pkey PRIMARY KEY (invoice_id, kind);


--
-- Name: rooms rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (id);


--
-- Name: rooms rooms_property_id_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_property_id_number_key UNIQUE (property_id, number);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: invoices_one_deposit; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX invoices_one_deposit ON public.invoices USING btree (lease_id) WHERE (type = 'deposit'::public.invoice_type);


--
-- Name: invoices_one_rent_per_month; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX invoices_one_rent_per_month ON public.invoices USING btree (lease_id, billing_month) WHERE (type = 'rent'::public.invoice_type);


--
-- Name: invoices_open_due_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invoices_open_due_idx ON public.invoices USING btree (status, due_date) WHERE (status = ANY (ARRAY['unpaid'::public.invoice_status, 'overdue'::public.invoice_status]));


--
-- Name: leases_pending_hold_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX leases_pending_hold_idx ON public.leases USING btree (hold_expires_at) WHERE (status = 'pending'::public.lease_status);


--
-- Name: leases_tenant_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX leases_tenant_id_idx ON public.leases USING btree (tenant_id);


--
-- Name: payments_invoice_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_invoice_id_idx ON public.payments USING btree (invoice_id);


--
-- Name: payments_submitted_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_submitted_idx ON public.payments USING btree (submitted_at) WHERE (status = 'submitted'::public.payment_status);


--
-- Name: properties_owner_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX properties_owner_id_idx ON public.properties USING btree (owner_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (lower(email));


--
-- Name: invoices invoices_lease_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_lease_id_fkey FOREIGN KEY (lease_id) REFERENCES public.leases(id);


--
-- Name: leases leases_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leases
    ADD CONSTRAINT leases_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id);


--
-- Name: leases leases_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leases
    ADD CONSTRAINT leases_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.users(id);


--
-- Name: payments payments_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id);


--
-- Name: payments payments_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(id);


--
-- Name: properties properties_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties
    ADD CONSTRAINT properties_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id);


--
-- Name: reminder_logs reminder_logs_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reminder_logs
    ADD CONSTRAINT reminder_logs_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id);


--
-- Name: rooms rooms_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id);


--
-- PostgreSQL database dump complete
--

\unrestrict dbmate


--
-- Dbmate schema migrations
--

INSERT INTO public.schema_migrations (version) VALUES
    ('20261128000000');
