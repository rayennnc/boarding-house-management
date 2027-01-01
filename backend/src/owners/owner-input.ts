import type { z } from 'zod';
import { signUpSchema, visibleText } from '../auth/auth.schemas.js';

// the three Indonesian time zones, under the names PostgreSQL knows them by
const TIME_ZONES = [
  { label: 'WIB', zone: 'Asia/Jakarta' },
  { label: 'WITA', zone: 'Asia/Makassar' },
  { label: 'WIT', zone: 'Asia/Jayapura' },
];

export interface Terminal {
  ask(question: string): Promise<string>;
  /** like ask, but what is typed is not shown */
  askHidden(question: string): Promise<string>;
  say(line: string): void;
}

/** repeats the question until the schema accepts the answer */
async function askFor(
  terminal: Terminal,
  label: string,
  schema: z.ZodType<string>,
): Promise<string> {
  for (;;) {
    const answer = await terminal.ask(`${label}`);
    const result = schema.safeParse(answer);
    if (result.success) return result.data;
    const reason = answer.trim()
      ? result.error.issues[0]!.message
      : 'is required';
    terminal.say(`  ! ${label}: ${reason}`);
  }
}

async function askPassword(
  terminal: Terminal,
  owner: { name: string; email: string },
): Promise<string> {
  for (;;) {
    const password = await terminal.askHidden('Password (hidden): ');
    // the whole sign-up schema, so the refused passwords apply here too
    const result = signUpSchema.safeParse({ ...owner, password });
    if (!result.success) {
      terminal.say(`  ! Password: ${result.error.issues[0]!.message}`);
    } else if ((await terminal.askHidden('Repeat it: ')) != password) {
      terminal.say('  ! The two passwords do not match.');
    } else {
      return password;
    }
  }
}

async function askTimeZone(terminal: Terminal) {
  const menu = TIME_ZONES.map(({ label }, i) => `${i + 1}) ${label}`).join(
    '   ',
  );
  for (;;) {
    const answer = await terminal.ask(`Time zone of the property, ${menu}: `);
    const choice = TIME_ZONES[Number(answer) - 1];

    if (choice) return choice;
    terminal.say('  ! Type 1, 2 or 3.');
  }
}

/** asks for everything, shows it back, and returns it only after a yes */
export async function collectOwnerInput(terminal: Terminal) {
  const { name: nameRule, email: emailRule } = signUpSchema.shape;
  const name = await askFor(terminal, 'Owner name', nameRule);
  const email = await askFor(terminal, 'Owner email', emailRule);
  const password = await askPassword(terminal, { name, email });
  const propertyName = await askFor(
    terminal,
    'Property name',
    visibleText(100),
  );
  const address = await askFor(terminal, 'Property address', visibleText(200));
  const { label, zone } = await askTimeZone(terminal);

  terminal.say('');
  terminal.say(`Owner name:       ${name}`);
  terminal.say(`Owner email:      ${email}`);
  terminal.say(`Property name:    ${propertyName}`);
  terminal.say(`Property address: ${address}`);
  terminal.say(`Time zone:        ${label} (${zone})`);
  const answer = await terminal.ask(
    'Type "yes" to create them, anything else cancels: ',
  );
  if (answer.trim().toLowerCase() !== 'yes') return null;
  return { name, email, password, propertyName, address, timezone: zone };
}
