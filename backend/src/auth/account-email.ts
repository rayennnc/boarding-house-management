/** the one form of an email address used to store it, find it and count sign-in attempts */
export function normalizeEmail(email: string): string {
  return email.trim().normalize('NFC').toLowerCase();
}

/** the normalized address a request body names, or '' when it names none. */
export function accountEmail(request: { body?: { email?: unknown } }): string {
  const email = request.body?.email;
  return typeof email === 'string' ? normalizeEmail(email) : '';
}
