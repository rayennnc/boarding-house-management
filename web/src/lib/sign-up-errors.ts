import type { Dictionary } from '@/i18n/dictionaries';

export type SignUpField = 'name' | 'email' | 'password';

export type SignUpErrors = {
  fields: Partial<Record<SignUpField, string>>;
  /** a problem that belongs to no field, or '' */
  form: string;
};

type Labels = Dictionary['register'];

function isField(value: unknown): value is SignUpField {
  return value === 'name' || value === 'email' || value === 'password';
}

// a 400 of the API carries `errors: [{ field, code }]`
function fieldErrors(body: unknown): { field: unknown; code: string }[] {
  const errors = (body as { errors?: unknown } | null)?.errors;
  return Array.isArray(errors) ? errors : [];
}

/** what to show for a refused sign-up, from the API's status and error codes */
export function signUpErrors(
  status: number,
  body: unknown,
  labels: Labels,
): SignUpErrors {
  if (status === 409) return { fields: { email: labels.emailTaken }, form: '' };
  if (status === 429) return { fields: {}, form: labels.tooManyAttempts };

  const fields: SignUpErrors['fields'] = {};

  for (const { field, code } of status === 400 ? fieldErrors(body) : []) {
    // one message per field: the first
    if (!isField(field) || fields[field]) continue;
    const messages: Record<string, string> = labels.errors[field];
    // a code the API gains letter stil marks the right field
    fields[field] = messages[code] ?? messages.other;
  }
  return { fields, form: Object.keys(fields).length > 0 ? '' : labels.failed };
}
