import { DatabaseService } from '../../src/database/database.service.js';
import { createFirstOwner } from '../../src/owners/first-owner.js';
import { createTempDatabase } from './temp-database.js';

const OWNER = {
  name: 'Sari',
  email: 'sari@example.com',
  passwordHash: 'not-a-real-hash',
  propertyName: 'Kost Melati',
  address: 'Jalan Contoh 1',
  timezone: 'Asia/Makassar',
};

let db: Awaited<ReturnType<typeof createTempDatabase>>;
let database: DatabaseService;

beforeAll(async () => {
  db = await createTempDatabase();
  database = new DatabaseService(db.pool);
});

afterAll(() => db.drop());

beforeEach(() => db.pool.query('TRUNCATE users CASCADE'));

/** every account with its property: all that the command can write */
async function stored() {
  const { rows } = await db.pool.query(
    `SELECT u.email, u.role, p.name AS property, p.timezone
     FROM users u LEFT JOIN properties p ON p.owner_id = u.id`,
  );
  return rows;
}

describe('createFirstOwner', () => {
  it('creates the owner with their property', async () => {
    await expect(createFirstOwner(database, OWNER)).resolves.toBe('created');

    await expect(stored()).resolves.toEqual([
      {
        email: 'sari@example.com',
        role: 'owner',
        property: 'Kost Melati',
        timezone: 'Asia/Makassar',
      },
    ]);
  });

  it('refuses when an owner exists, even one without a password', async () => {
    // like the owner in the development seed
    await db.pool.query(
      `INSERT INTO users (name, email, role)
       VALUES ('Seed', 'seed@example.com', 'owner')`,
    );

    await expect(createFirstOwner(database, OWNER)).resolves.toBe(
      'owner-exists',
    );
    await expect(stored()).resolves.toHaveLength(1);
  });

  it('leaves an existing account with that email as it is', async () => {
    await db.pool.query(
      `INSERT INTO users (name, email)
       VALUES ('Tenant', 'SARI@example.com')`,
    );

    await expect(createFirstOwner(database, OWNER)).resolves.toBe(
      'email-taken',
    );
    await expect(stored()).resolves.toEqual([
      {
        email: 'SARI@example.com',
        role: 'tenant',
        property: null,
        timezone: null,
      },
    ]);
  });

  it('keeps no owner when the property cannot be saved', async () => {
    const broken = { ...OWNER, propertyName: null as unknown as string };

    await expect(createFirstOwner(database, broken)).rejects.toThrow();
    await expect(stored()).resolves.toEqual([]);
  });

  it('creates one owner when two runs finish at the same moment', async () => {
    const outcomes = await Promise.all([
      createFirstOwner(database, OWNER),
      createFirstOwner(database, { ...OWNER, email: 'other@example.com' }),
    ]);

    expect(outcomes.sort()).toEqual(['created', 'owner-exists']);
    await expect(stored()).resolves.toHaveLength(1);
  });
});
