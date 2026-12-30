-- migrate:up

-- one account can hold one room at a time. a lapsed hold still counts until it is marked
-- 'expired', which the booking transaction does for the caller before it inserts.
CREATE UNIQUE INDEX leases_one_pending_per_tenant
    ON leases (tenant_id)
    WHERE status = 'pending';

-- migrate:down

DROP INDEX leases_one_pending_per_tenant;
