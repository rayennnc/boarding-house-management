import { readFileSync } from 'node:fs';

/** words a password must not be built from, besides the user's own name and email */
const APP_NAMES = [
  'Kost Booking',
  'Kost Booking System',
  'Boarding House Management',
];

/** the form passwords are compared in: NFKC, which is what gets hashed, without letter case
 * normalised again because lower-casing can leave letters that compose
 */
const fold = (value: string) =>
  value.normalize('NFKC').toLowerCase().normalize('NFKC');

/** for names and addresses: letters and numbers only, without the digits at the end */
const core = (value: string) => {
  const compact = fold(value).replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  // a value that is nothing but digits keeps them, or every number would match it
  return compact.replace(/\p{Nd}+$/u, '') || compact;
};

// read at the start-up, so a build that lacks the file fails to start instead of accepting everything
const commonPasswords = new Set(
  readFileSync(new URL('./password-blocklist.txt', import.meta.url), 'utf-8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map(fold),
);

type Refusal = { code: 'common_password' | 'context_word'; message: string };

/** why a new password is refused, or undefined when it may be used. only whole passwords are compared: a paraphrase that merely contains a name is fine */
export function refusedPasswordReason(
  password: string,
  owner: { name: string; email: string },
): Refusal | undefined {
  if (commonPasswords.has(fold(password))) {
    return {
      code: 'common_password',
      message: 'is a commonly used password; try several unrelated words',
    };
  }

  const words = [
    owner.name,
    owner.email,
    owner.email.split('@')[0],
    ...APP_NAMES,
  ];
  if (words.map(core).filter(Boolean).includes(core(password))) {
    return {
      code: 'context_word',
      message:
        'is based on your name, email or the app name. try several unrelated words',
    };
  }
  return undefined;
}
