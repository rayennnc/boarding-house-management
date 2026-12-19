import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { PropertyDto } from './property.dto.js';

/** reads properties. columns are named (never *), so owner_id never reaches the API */
@Injectable()
export class PropertiesRepository {
    constructor(private readonly database: DatabaseService) {}

    async findAll(): Promise<PropertyDto[]> {
        const { rows } = await this.database.query<PropertyDto>(
            'SELECT id, name, address FROM properties ORDER BY name, id',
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
