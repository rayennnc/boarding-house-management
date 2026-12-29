import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import type { BookingDto } from './booking.dto.js';

/** how far ahead a move-in date may be */
export const MAX_DAYS_AHEAD = 30;

export type Refusal =
  'room-not-found' | 'date-out-of-range' | 'room-taken' | 'already-holding';

// one projection for every read. a hold past its deadline reads as expired, marked or not
const SELECT_BOOKINGS = `
  SELECT l.id, l.room_id AS "roomId", r.number AS "roomNumber",
         to_char(lower(l.period), 'YYYY-MM-DD') AS "moveIn",
         CASE WHEN l.status = 'pending' AND l.hold_expires_at < now()
              THEN 'expired' ELSE l.status::text END AS status,
         l.monthly_price AS "monthlyPrice", l.deposit_amount AS "depositAmount",
         l.hold_expires_at AS "holdExpiresAt"
    FROM leases l
    JOIN rooms r ON r.id = l.room_id`;

@Injectable()
export class BookingsRepository {
  constructor(private readonly database: DatabaseService) {}

  /** holds a room for 24 hours in one transaction (query 1 in db/queries/kost_queries.sql)
   * the database constraints decide who wins a race. the room only makes bookings of one room
   * wait in line, so the losers get a clean violation instead of a deadlock
   */
  async hold(
    tenantId: string,
    roomId: string,
    moveIn: string,
  ): Promise<BookingDto | Refusal> {
    try {
      return await this.database.transaction(async (client) => {
        const room = await lockRoom(client, roomId, moveIn);
        if (!room) return 'room-not-found';
        if (!room.inRange) return 'date-out-of-range';

        await releaseLapsedHolds(client, roomId, tenantId);
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO leases (room_id, tenant_id, period, monthly_price, deposit_amount, hold_expires_at)
                    VALUES ($1::uuid, $2::uuid, daterange($3::date, NULL, '[)'), $4, $4, now() + interval '24 hours')
                    RETURNING id`,
          [roomId, tenantId, moveIn, room.price],
        );
        const { rows } = await client.query<BookingDto>(
          `${SELECT_BOOKINGS} WHERE l.id = $1::uuid`,
          [inserted.rows[0]!.id],
        );
        return rows[0]!;
      });
    } catch (error) {
      if (violates(error, 'leases_no_overlap')) return 'room-taken';
      if (violates(error, 'leases_one_pending_per_tenant')) {
        return 'already-holding';
      }
      throw error;
    }
  }

  /** newest first. the tenant id comes from the session, so nobody reads another's bookings */
  async findByTenant(tenantId: string): Promise<BookingDto[]> {
    const { rows } = await this.database.query<BookingDto>(
      `${SELECT_BOOKINGS} WHERE l.tenant_id = $1::uuid ORDER BY l.created_at DESC, l.id`,
      [tenantId],
    );
    return rows;
  }
}

// the move-in window is jugded by the database clock, in the property's local date
async function lockRoom(client: PoolClient, roomId: string, moveIn: string) {
  const { rows } = await client.query<{ price: number; inRange: boolean }>(
    `SELECT r.monthly_price AS price,
        $2::date - (now() AT TIME ZONE p.timezone)::date BETWEEN 0 AND $3 AS "inRange"
        FROM rooms r
        JOIN properties p ON p.id = r.property_id
        WHERE r.id = $1::uuid AND r.is_active
        FOR NO KEY UPDATE OF r`,
    [roomId, moveIn, MAX_DAYS_AHEAD],
  );
  return rows[0];
}

// query 3 narrowed to this room and this tenant: a lapsed hold must block neither
// unpaid invoices of the released leases are voided with them
async function releaseLapsedHolds(
  client: PoolClient,
  roomId: string,
  tenantId: string,
): Promise<void> {
  await client.query(
    `WITH released AS (
        UPDATE leases SET status = 'expired'
        WHERE status = 'pending' AND hold_expires_at < now()
        AND (room_id = $1::uuid OR tenant_id = $2::uuid)
        RETURNING id
        )
        UPDATE invoices SET status = 'void'
        WHERE lease_id IN (SELECT id FROM released) AND status IN ('unpaid', 'overdue')`,
    [roomId, tenantId],
  );
}

function violates(error: unknown, constraint: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'constraint' in error &&
    error.constraint === constraint
  );
}
