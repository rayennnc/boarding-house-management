import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { RoomDto } from './room.dto.js';

/**
 * Reads rooms for the public list. Both queries name their columns (never *), so internal
 * columns cannot leak into the API, and every value is a bind parameter.
 */
@Injectable()
export class RoomsRepository {
  constructor(private readonly database: DatabaseService) {}

  /** active rooms of a property, ordered by room number */
  async findActive(propertyId: string): Promise<RoomDto[]> {
    const { rows } = await this.database.query<RoomDto>(
      `SELECT r.id, r.number, r.monthly_price AS "monthlyPrice"
            FROM rooms r
            WHERE r.property_id = $1::uuid AND r.is_active
            ORDER BY r.number`,
      [propertyId],
    );
    return rows;
  }

  /**
   * active rooms that are free from a move-in date onward (an open-ended stay).
   * this is query 9 in db/queries/kost_queries.sql, with named columns and an order.
   * a room is taken when a pending, confirmed or active lease overlaps [moveIn, infinity).
   * a pending lease whose hold has lapsed no longer counts, even before it is marked
   * 'expired': the booking transaction releases it when someone books the room.
   */
  async findAvailableFrom(
    propertyId: string,
    moveIn: string,
  ): Promise<RoomDto[]> {
    const { rows } = await this.database.query<RoomDto>(
      `SELECT r.id, r.number, r.monthly_price AS "monthlyPrice"
        FROM rooms r
        WHERE r.property_id = $1::uuid AND r.is_active
            AND NOT EXISTS (
                SELECT 1 FROM leases l 
                WHERE l.room_id = r.id
                    AND l.status IN ('pending', 'confirmed', 'active')
                    AND NOT (l.status = 'pending' AND l.hold_expires_at < now())
                    AND l.period && daterange($2::date, NULL, '[)')
            )
        ORDER BY r.number`,
      [propertyId, moveIn],
    );
    return rows;
  }
}
