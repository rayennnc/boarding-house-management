import { Injectable } from '@nestjs/common';
import { MAX_DAYS_AHEAD } from '../bookings/bookings.repository.js';
import { DatabaseService } from '../database/database.service.js';
import { PropertyDto } from './property.dto.js';

/** reads properties. columns are named (never *), so owner_id never reaches the API */
@Injectable()
export class PropertiesRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll(): Promise<PropertyDto[]> {
    const { rows } = await this.database.query<PropertyDto>(
      // the move-in window counts from the same "today" as the booking transaction
      `SELECT id, name, address, timezone,
              to_char(today, 'YYYY-MM-DD') AS "moveInFrom",
              to_char(today + $1::int, 'YYYY-MM-DD') AS "moveInUntil"
         FROM properties
        CROSS JOIN LATERAL (SELECT (now() AT TIME ZONE timezone)::date AS today) AS local_day
        ORDER BY name, id`,
      [MAX_DAYS_AHEAD],
    );
    return rows;
  }

  async exists(id: string): Promise<boolean> {
    const { rows } = await this.database.query<{ exists: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM properties WHERE id = $1::uuid) AS exists',
      [id],
    );
    return rows[0]?.exists === true;
  }
}
