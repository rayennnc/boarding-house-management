-- =====================================================================
-- Kost booking system: query patterns for the application layer.
-- $1, $2, ... are bind parameters (use your driver's placeholders).
-- This is a reference, not a script to run top to bottom.
-- =====================================================================

-- 1. Create a booking and hold the room for 24 hours. Run the three statements in ONE transaction.
--    CHANGED: added the room lock and the release of lapsed holds. A second pending booking
--    of one tenant fails on leases_one_pending_per_tenant (SQLSTATE 23505) -> HTTP 409.
--    1a. Lock the room, so bookings of the same room wait in line. $1 = room_id,
--        $2 = move-in date, $3 = days ahead allowed (30)
--        0 rows: no such room for rent (404). "inRange" false: date outside the window (400).
SELECT r.monthly_price AS price,
       $2::date - (now() AT TIME ZONE p.timezone)::date BETWEEN 0 AND $3 AS "inRange"
FROM rooms r
JOIN properties p ON p.id = r.property_id
WHERE r.id = $1::uuid AND r.is_active
FOR NO KEY UPDATE OF r;

--    1b. Query 3, narrowed to this room and this tenant. $1 = room_id, $2 = tenant_id
WITH released AS (
  UPDATE leases SET status = 'expired'
  WHERE status = 'pending' AND hold_expires_at < now()
    AND (room_id = $1::uuid OR tenant_id = $2::uuid)
  RETURNING id
)
UPDATE invoices SET status = 'void'
WHERE lease_id IN (SELECT id FROM released) AND status IN ('unpaid', 'overdue');

--    1c. Insert. $4 = price from 1a. A taken room fails with SQLSTATE 23P01 -> HTTP 409.
INSERT INTO leases (room_id, tenant_id, period, monthly_price, deposit_amount, hold_expires_at)
VALUES ($1::uuid, $2::uuid, daterange($3::date, NULL, '[)'), $4, $4, now() + interval '24 hours')
RETURNING id;

-- 2. Create the deposit invoice for that booking. $1 = lease_id
INSERT INTO invoices (lease_id, type, due_date, amount)
SELECT l.id, 'deposit', (l.hold_expires_at AT TIME ZONE p.timezone)::date, l.deposit_amount
FROM leases l
JOIN rooms r      ON r.id = l.room_id
JOIN properties p ON p.id = r.property_id
WHERE l.id = $1::uuid AND l.status = 'pending' AND l.deposit_amount > 0
RETURNING id;

-- 3. Release expired holds and void their unpaid invoices (job, every few minutes).
--    CHANGED: the deposit invoice of an expired booking used to stay 'unpaid', then turned
--    'overdue' (query 6) and showed up as arrears (query 11). It is now voided in the same
--    statement. A payment already submitted for such an invoice but not yet verified is
--    handled manually (same case as the note in 4d).
WITH expired AS (
  UPDATE leases SET status = 'expired'
  WHERE status = 'pending' AND hold_expires_at < now()
  RETURNING id
)
UPDATE invoices SET status = 'void'
WHERE lease_id IN (SELECT id FROM expired) AND status IN ('unpaid', 'overdue');

-- 4. Verify a payment. Run the four statements in ONE transaction.
--    4a. Lock the invoice first, so two concurrent verifications cannot miss each other.
--        $1 = payment_id
SELECT i.id FROM invoices i
JOIN payments p ON p.invoice_id = i.id
WHERE p.id = $1::uuid
FOR UPDATE OF i;

--    4b. Mark the payment verified. $1 = payment_id, $2 = reviewer user_id
--        0 rows means it was already reviewed: roll back.
UPDATE payments SET status = 'verified', verified_by = $2::uuid, verified_at = now()
WHERE id = $1::uuid AND status = 'submitted'
RETURNING invoice_id;

--    4c. Mark the invoice paid once verified payments cover it. $1 = invoice_id
UPDATE invoices i SET status = 'paid'
WHERE i.id = $1::uuid AND i.status IN ('unpaid', 'overdue')
  AND (SELECT COALESCE(sum(p.amount), 0) FROM payments p
       WHERE p.invoice_id = i.id AND p.status = 'verified') >= i.amount
RETURNING i.id, i.type, i.lease_id;

--    4d. Only when a deposit invoice became paid: confirm the booking. $1 = lease_id
--        0 rows means the hold already expired: handle manually (refund or re-book).
UPDATE leases SET status = 'confirmed', hold_expires_at = NULL
WHERE id = $1::uuid AND status = 'pending';

-- 5. Generate this month's rent invoices (daily job). Safe to re-run.
--    Due date = the move-in day of month, capped to the month's last day.
INSERT INTO invoices (lease_id, type, billing_month, due_date, amount)
SELECT l.id, 'rent', m.month_start,
       LEAST(m.month_start + (EXTRACT(day FROM lower(l.period))::int - 1),
             (m.month_start + interval '1 month - 1 day')::date),
       l.monthly_price
FROM leases l
JOIN rooms r      ON r.id = l.room_id
JOIN properties p ON p.id = r.property_id
CROSS JOIN LATERAL (
  SELECT date_trunc('month', now() AT TIME ZONE p.timezone)::date AS month_start
) m
WHERE l.status = 'active'
ON CONFLICT (lease_id, billing_month) WHERE type = 'rent' DO NOTHING;

-- 6. Mark unpaid invoices past their due date as overdue (daily job, property-local date).
UPDATE invoices i SET status = 'overdue'
FROM leases l, rooms r, properties p
WHERE i.status = 'unpaid' AND l.id = i.lease_id AND r.id = l.room_id AND p.id = r.property_id
  AND i.due_date < (now() AT TIME ZONE p.timezone)::date;

-- 7. Activate confirmed leases whose move-in date has arrived (daily job).
UPDATE leases l SET status = 'active'
FROM rooms r JOIN properties p ON p.id = r.property_id
WHERE r.id = l.room_id AND l.status = 'confirmed'
  AND lower(l.period) <= (now() AT TIME ZONE p.timezone)::date;

-- 8. Check-out: close the open period and end the lease. $1 = lease_id, $2 = move-out date
--    CHANGED: only allowed when the move-out date is today (property-local) or earlier.
--    A future date used to set status 'ended' immediately, which removed the lease from
--    leases_no_overlap and let the room be booked while the tenant still lived there.
--    0 rows means: the lease is not active, the date is not after the move-in date,
--    or the date is in the future.
UPDATE leases l SET period = daterange(lower(l.period), $2::date, '[)'), status = 'ended'
FROM rooms r JOIN properties p ON p.id = r.property_id
WHERE l.id = $1::uuid AND r.id = l.room_id AND l.status = 'active'
  AND $2::date > lower(l.period)
  AND $2::date <= (now() AT TIME ZONE p.timezone)::date;

-- 9. Rooms free from a move-in date onward (open-ended stay). $1 = property_id, $2 = move-in date
--    CHANGED: a pending lease whose hold has lapsed no longer hides the room.
SELECT r.* FROM rooms r
WHERE r.property_id = $1::uuid AND r.is_active
  AND NOT EXISTS (
    SELECT 1 FROM leases l
    WHERE l.room_id = r.id
      AND l.status IN ('pending', 'confirmed', 'active')
      AND NOT (l.status = 'pending' AND l.hold_expires_at < now())
      AND l.period && daterange($2::date, NULL, '[)')
  );

-- 10. Occupancy per property, today in each property's timezone.
--     At most one active lease can cover a room today, so rows are never double-counted.
SELECT p.id, p.name,
       count(*) FILTER (WHERE r.is_active)                      AS rentable_rooms,
       count(*) FILTER (WHERE r.is_active AND l.id IS NOT NULL) AS occupied_rooms
FROM properties p
JOIN rooms r ON r.property_id = p.id
LEFT JOIN leases l ON l.room_id = r.id AND l.status = 'active'
                  AND l.period @> (now() AT TIME ZONE p.timezone)::date
GROUP BY p.id, p.name;

-- 11. Arrears per tenant, net of verified partial payments. $1 = property_id
SELECT u.id, u.name, count(*) AS overdue_invoices,
       sum(i.amount - COALESCE(pv.paid, 0)) AS total_due
FROM invoices i
JOIN leases l ON l.id = i.lease_id
JOIN rooms r  ON r.id = l.room_id
JOIN users u  ON u.id = l.tenant_id
LEFT JOIN LATERAL (
  SELECT sum(p.amount) AS paid FROM payments p
  WHERE p.invoice_id = i.id AND p.status = 'verified'
) pv ON true
WHERE r.property_id = $1::uuid AND i.status = 'overdue'
GROUP BY u.id, u.name
ORDER BY total_due DESC;
