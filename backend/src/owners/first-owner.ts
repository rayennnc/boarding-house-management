import type { PoolClient } from 'pg';
import type { DatabaseService } from '../database/database.service.js';

// any fixed number will do: every run takes the same lock, so they queue up
const FIRST_OWNER_LOCK = 13_001;

export interface FirstOwner {
  name: string;
  email: string;
  passwordHash: string;
  propertyName: string;
  address: string;
  timezone: string;
}

export async function ownerExists(client: PoolClient): Promise<boolean> {
  const { rows } = await client.query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM users WHERE role = 'owner') AS exists`,
  );
  return rows[0]!.exists;
}

/** creates the owner and the property, both or neither, only while there is no owner */
export function createFirstOwner(database: DatabaseService, owner: FirstOwner) {
  return database.transaction(async (client) => {
    // held until commit or rollback. without it, two runs at the same moment
    // would both find no owner and create one each
    await client.query('SELECT pg_advisory_xact_lock($1)', [FIRST_OWNER_LOCK]);
    if (await ownerExists(client)) return 'owner-exists';

    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO users (name, email, password_hash, role)
            VALUES ($1, $2, $3, 'owner')
            ON CONFLICT (lower(email)) DO NOTHING
            RETURNING id`,
      [owner.name, owner.email, owner.passwordHash],
    );
    // the address belongs to an existing account, which is left as it is
    if (!rows[0]) return 'email-taken';

    await client.query(
      `INSERT INTO properties (owner_id, name, address, timezone)
            VALUES ($1, $2, $3, $4)`,
      [rows[0].id, owner.propertyName, owner.address, owner.timezone],
    );
    return 'created';
  });
}
