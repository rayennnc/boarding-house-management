import { describe, expect, it } from 'vitest';
import { getDictionary } from '../i18n/dictionaries';
import { signUpErrors, type SignUpField } from './sign-up-errors';

const labels = getDictionary('en').register;
const refused = (errors: { field: string; code: string }[]) =>
  signUpErrors(400, { errors }, labels);

describe('signUpErrors', () => {
  // the same pairs as the API's end-to-end test (backend/test/auth.e2e-spec.ts)
  it.each<[SignUpField, string]>([
    ['name', 'too_short'],
    ['name', 'too_long'],
    ['name', 'control_characters'],
    ['name', 'no_visible_character'],
    ['email', 'invalid_format'],
    ['email', 'too_long'],
    ['password', 'too_short'],
    ['password', 'too_long'],
    ['password', 'common_password'],
    ['password', 'context_word'],
  ])('has its own message for %s %s', (field, code) => {
    const message = refused([{ field, code }]).fields[field];

    expect(message).toBeDefined();
    expect(message).not.toBe(labels.errors[field].other);
  });

  it('shows the first problem of each field', () => {
    const result = refused([
      { field: 'name', code: 'too_short' },
      { field: 'name', code: 'no_visible_character' },
      { field: 'password', code: 'context_word' },
    ]);

    expect(result).toEqual({
      fields: {
        name: labels.errors.name.too_short,
        password: labels.errors.password.context_word,
      },
      form: '',
    });
  });

  it('still marks the field for a code it does not know', () => {
    expect(refused([{ field: 'email', code: 'new_rule' }]).fields).toEqual({
      email: labels.errors.email.other,
    });
  });

  it('says that the email is taken on a 409', () => {
    expect(signUpErrors(409, null, labels)).toEqual({
      fields: { email: labels.emailTaken },
      form: '',
    });
  });

  it('says to try later on a 429', () => {
    expect(signUpErrors(429, null, labels).form).toBe(labels.tooManyAttempts);
  });

  it.each([
    [400, null],
    [400, { errors: [{ field: '', code: 'unrecognized_keys' }] }],
    [403, { message: 'Forbidden' }],
    [500, '<html>'],
  ])('shows only a general message for %i %j', (status, body) => {
    expect(signUpErrors(status, body, labels)).toEqual({
      fields: {},
      form: labels.failed,
    });
  });
});
