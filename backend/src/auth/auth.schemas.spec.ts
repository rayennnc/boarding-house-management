import { signInSchema, signUpSchema } from './auth.schemas.js';

const VALID = {
  name: 'Budi',
  email: 'budi@example.com',
  password: 'a long enough password',
};
// 64 + 1 + 63 + 1 + 63 + 1 + 61 = 254 characters.
const longEmail = (lastLabel: number) =>
  `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(lastLabel)}`;

describe('signUpSchema', () => {
  it('trims and lower-cases the email, and trims the name', () => {
    const result = signUpSchema.parse({
      ...VALID,
      name: '  Budi  ',
      email: '  Budi@Example.COM ',
    });

    expect(result).toMatchObject({ name: 'Budi', email: 'budi@example.com' });
  });

  it('keeps the password exactly as typed', () => {
    const password = '  spaces at both ends  ';

    expect(signUpSchema.parse({ ...VALID, password }).password).toBe(password);
  });

  it.each([
    ['a password of 15 characters', { password: 'é'.repeat(15) }],
    ['a password of 128 characters', { password: 'a'.repeat(128) }],
    ['15 emoji, counted as code points', { password: '🔑'.repeat(15) }],
    ['a password of only spaces', { password: ' '.repeat(15) }],
    ['a name in another script', { name: '山田' }],
    ['a name that is only a number', { name: '7' }],
    ['an email of 254 characters', { email: longEmail(61) }],
    ['15 typed, one of them U+FDFA', { password: 'a'.repeat(14) + '\uFDFA' }],
  ])('accepts %s', (_label, change) => {
    expect(signUpSchema.safeParse({ ...VALID, ...change }).success).toBe(true);
  });

  it.each([
    ['a password of 14 characters', { password: 'a'.repeat(14) }],
    ['14 emoji (28 UTF-16 units)', { password: '🔑'.repeat(14) }],
    [
      '8 accented letters typed as 16 code points',
      { password: 'é'.normalize('NFD').repeat(8) },
    ],
    ['one U+FDFA, which NFKC turns into 18', { password: '\uFDFA' }],
    ['14 typed, one of them U+FDFA', { password: 'a'.repeat(13) + '\uFDFA' }],
    ['a password of 129 characters', { password: 'a'.repeat(129) }],
    [
      '22 typed that NFKC turns into 141',
      { password: 'a'.repeat(15) + '\uFDFA'.repeat(7) },
    ],
    ['an empty name', { name: '' }],
    ['a name of only spaces', { name: '   ' }],
    ['a name of only zero-width spaces', { name: '\u200B\u200B' }],
    ['a name of only an invisible letter', { name: '\u3164' }],
    ['a name of only punctuation', { name: '...' }],
    ['a name with a newline inside', { name: 'Bu\ndi' }],
    ['a name with a NUL character', { name: 'Bu\u0000di' }],
    ['a name of 101 characters', { name: 'a'.repeat(101) }],
    ['a name that is not text', { name: 42 }],
    ['an email without @', { email: 'budi.example.com' }],
    ['an email with a non-ASCII letter', { email: 'bûdi@example.com' }],
    ['an email of 255 characters', { email: longEmail(62) }],
    ['a role', { role: 'owner' }],
    ['any other unknown property', { isAdmin: true }],
    ['a missing name', { name: undefined }],
    ['a missing email', { email: undefined }],
    ['a missing password', { password: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(signUpSchema.safeParse({ ...VALID, ...change }).success).toBe(false);
  });

  it.each([[null], [[]], ['text'], [42]])('rejects the body %j', (body) => {
    expect(signUpSchema.safeParse(body).success).toBe(false);
  });

  it.each([
    ['a common password', { password: 'PasswordPassword' }, /commonly used/],
    [
      'a password built from the name sent with it',
      { name: 'Budi Santoso', password: 'BudiSantoso2026' },
      /based on your name/,
    ],
    [
      'the email sent with it as the password',
      {
        email: 'Budi.Santoso@Example.com',
        password: 'budi.santoso@example.com',
      },
      /based on your name/,
    ],
  ])('refuses %s', (_label, change, message) => {
    const result = signUpSchema.safeParse({ ...VALID, ...change });

    expect(result.error?.issues).toMatchObject([
      { path: ['password'], message: expect.stringMatching(message) },
    ]);
  });
});

describe('signInSchema', () => {
  it('normalizes the email and accepts a short password', () => {
    expect(
      signInSchema.parse({ email: ' Budi@Example.com', password: 'short' }),
    ).toEqual({ email: 'budi@example.com', password: 'short' });
  });

  it('does not check the list, so an older password keeps working', () => {
    const body = { email: VALID.email, password: 'passwordpassword' };

    expect(signInSchema.safeParse(body).success).toBe(true);
  });

  it.each([
    ['an unknown property', { role: 'owner' }],
    ['a password that is not text', { password: ['a'] }],
    ['a huge password', { password: 'a'.repeat(1025) }],
  ])('rejects %s', (_label, change) => {
    const body = { email: VALID.email, password: VALID.password, ...change };

    expect(signInSchema.safeParse(body).success).toBe(false);
  });
});
