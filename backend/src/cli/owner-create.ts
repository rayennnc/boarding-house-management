import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { AppModule } from '../app.module.js';
import { DatabaseService } from '../database/database.service.js';
import { createFirstOwner, ownerExists } from '../owners/first-owner.js';
import { collectOwnerInput } from '../owners/owner-input.js';
import { Cancelled, openTerminal } from './terminal.js';

const MESSAGES = {
  created: 'Owner and property created. You can sign in on the web now.',
  cancelled: 'Cancelled. Nothing was saved',
  'owner-exists':
    'An owner already exists, so nothing was saved. To correct a value, see docs/first-owner.md.',
  'email-taken':
    'That email already has an account, so nothing was saved. Run the command again with another one.',
};

async function run(
  app: INestApplicationContext,
): Promise<keyof typeof MESSAGES> {
  const database = app.get(DatabaseService);
  // asked first, so nobody types everything only to be refused
  if (await database.transaction(ownerExists)) return 'owner-exists';

  const terminal = openTerminal();
  const input = await collectOwnerInput(terminal)
    .catch((error: unknown) => {
      if (error instanceof Cancelled) return null;
      throw error;
    })
    .finally(() => terminal.close());
  if (!input) return 'cancelled';

  const { password, ...owner } = input;
  const passwordHash = await app.get(PasswordHasher).hash(password);
  return createFirstOwner(database, { ...owner, passwordHash });
}

// the password must be typed by a person, not piped in or left in a script
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('owner:create needs an interactive terminal.');
  process.exit(1);
}

// the application without its HTTP server: same configuration, same password hasher
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const outcome = await run(app);
  console.log(`\n${MESSAGES[outcome]}`);
  process.exitCode = outcome === 'created' ? 0 : 1;
} finally {
  await app.close();
}
