/**
 * a real calendar date written as YYYY-MM-DD, or undefined for anything else.
 * the same rule as the API's ParseIsoDatePipe, so a bad query string is ignored, not an error.
 */
export function parseIsoDate(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value !== 'string') return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;

  const [year = 0, month = 0, day = 0] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return real ? value : undefined;
}
