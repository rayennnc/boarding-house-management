import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { RoomDto } from './room.dto.js';

/**
 * a room is taken when a pending, confirmed or active lease overlaps [from, infinity).
 * a pending lease whose hold has lapsed no longer counts, even before it is marked
 * 'expired': the booking transaction releases it when someone books the room.
 * `from` is SQL text written in this file, never a value from a request.
 */
const takenFrom = (from: string) => `EXISTS (
          SELECT 1 FROM leases l
           WHERE l.room_id = r.id
             AND l.status IN ('pending', 'confirmed', 'active')
             AND NOT (l.status = 'pending' AND l.hold_expires_at < now())
             AND l.period && daterange(${from}, NULL, '[)')
        )`;

/**
 * Reads rooms for the public list. Both queries name their columns (never *), so internal
 * columns cannot leak into the API, and every value is a bind parameter.
 */
@Injectable()
export class RoomsRepository {
  constructor(private readonly database: DatabaseService) {}

  /**
   * active rooms of a property, ordered by room number, each marked as free or taken
   * as of today in the property's local date
   */
  async findActive(propertyId: string): Promise<RoomDto[]> {
    const { rows } = await this.database.query<RoomDto>(
      `SELECT r.id, r.number, r.monthly_price AS "monthlyPrice",
              NOT ${takenFrom('(now() AT TIME ZONE p.timezone)::date')} AS available
         FROM rooms r
         JOIN properties p ON p.id = r.property_id
        WHERE r.property_id = $1::uuid AND r.is_active
        ORDER BY r.number`,
      [propertyId],
    );
    return rows;
  }

  /**
   * active rooms that are free from a move-in date onward (an open-ended stay).
   * this is query 9 in db/queries/kost_queries.sql, with named columns and an order.
   */
  async findAvailableFrom(
    propertyId: string,
    moveIn: string,
  ): Promise<RoomDto[]> {
    const { rows } = await this.database.query<RoomDto>(
      `SELECT r.id, r.number, r.monthly_price AS "monthlyPrice", true AS available
         FROM rooms r
        WHERE r.property_id = $1::uuid AND r.is_active
          AND NOT ${takenFrom('$2::date')}
        ORDER BY r.number`,
      [propertyId, moveIn],
    );
    return rows;
  }
}
