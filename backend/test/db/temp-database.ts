import { randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { pgTypes } from '../../src/database/pg-types.js';

const MIGRATIONS = new URL('../../../db/migrations/', import.meta.url);

/** a throwaway database with every migration applied, so no test touches real data. */
export async function createTempDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set (see backend/.env.example).');
  }
  const name = `kost_test_${randomBytes(6).toString('hex')}`;
  const admin = new Pool({ connectionString: url, max: 1 });
  await admin.query(`CREATE DATABASE ${name}`);

  const testUrl = new URL(url);
  testUrl.pathname = `/${name}`;
  // enough connections for the concurrent cases to really race each other.
  const pool = new Pool({
    connectionString: testUrl.href,
    max: 12,
    types: pgTypes,
  });
  // log only the message: an unhandled pool error is printed with its client object,
  // and that includes the database password.
  pool.on('error', (error) => console.warn(`pg pool: ${error.message}`));

  const drop = async () => {
    await pool.end();
    // without FORCE: the server waits for the closing connections instead of killing them.
    await admin.query(`DROP DATABASE ${name}`);
    await admin.end();
  };

  try {
    const files = (await readdir(MIGRATIONS)).filter((file) =>
      file.endsWith('.sql'),
    );
    for (const file of files.sort()) {
      const sql = await readFile(new URL(file, MIGRATIONS), 'utf8');
      await pool.query(sql.split(/^-- migrate:down/m)[0]!);
    }
  } catch (error) {
    await drop();
    throw error;
  }

  return { pool, drop, url: testUrl.href };
}
