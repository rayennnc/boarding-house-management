import { z } from 'zod';
import { normalizeEmail } from './account-email.js';
import { refusedPasswordReason } from './password-blocklist.js';

const PASSWORD_MIN_LENGTH = 15;
const PASSWORD_MAX_LENGTH = 128;

/** code points of the form that gets hashed (PasswordHasher applies NFKC itself). */
const passwordLength = (password: string) =>
  Array.from(password.normalize('NFKC')).length;

const email = z.string().transform(normalizeEmail).pipe(z.email().max(254));

/** one line of text, trimmed and NFC, with at least one visible letter or number */
export const visibleText = (maxLength: number) =>
  z
    .string()
    .transform((value) => value.normalize('NFC').trim())
    .pipe(
      z
        .string()
        .min(1)
        .max(maxLength)
        .refine((value) => !/[\p{Cc}\p{Cs}]/u.test(value), {
          error: 'must not contain control characters',
          params: { code: 'control_characters' },
        })
        .refine(
          // some "letters" (such as U+3164) render as nothing, so they do not count.
          (value) =>
            /(?!\p{Default_Ignorable_Code_Point})[\p{L}\p{N}]/u.test(value),
          {
            error: 'must contain a visible letter or number',
            params: { code: 'no_visible_character' },
          },
        ),
    );

const name = visibleText(100);

// never trimmed or rewritten here, and no rules on which characters are allowed.
const newPassword = z
  .string()
  .refine(
    // both lengths: NFKC can turn one typed character into many (U+FDFA becomes 18).
    (value) =>
      Array.from(value).length >= PASSWORD_MIN_LENGTH &&
      passwordLength(value) >= PASSWORD_MIN_LENGTH,
    {
      error: `must be at least ${PASSWORD_MIN_LENGTH} characters`,
      params: { code: 'too_short' },
    },
  )
  .refine((value) => passwordLength(value) <= PASSWORD_MAX_LENGTH, {
    error: `must be at most ${PASSWORD_MAX_LENGTH} characters`,
    params: { code: 'too_long' },
  });

// strictObject: a property the server does not know (such as role) is a 400, never ignored.
export const signUpSchema = z
  .strictObject({ name, email, password: newPassword })
  .superRefine((body, context) => {
    const refused = refusedPasswordReason(body.password, body);
    if (refused) {
      context.addIssue({
        code: 'custom',
        path: ['password'],
        message: refused.message,
        params: { code: refused.code },
      });
    }
  });

// no minimum here, so a password set under an older rule keeps working.
export const signInSchema = z.strictObject({
  email,
  password: z.string().max(1024),
});

export type SignUp = z.infer<typeof signUpSchema>;
export type SignIn = z.infer<typeof signInSchema>;
