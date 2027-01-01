import type { Dictionary } from '@/i18n/dictionaries';

type Labels = Dictionary['booking'];

export type BookingError = { message: string; seeBookings: boolean };

/** what to say about a booking the API refused, from its status and stable code (PRD 9)
 * 401 is not handled here: the form sends the person to sign-in again
 */
export function bookingError(
  status: number,
  body: unknown,
  labels: Labels,
): BookingError {
  const { code, errors } = (body ?? {}) as {
    code?: string;
    errors?: { field: string; code: string }[];
  };
  const say = (message: string, seeBookings = false) => ({
    message,
    seeBookings,
  });

  if (code === 'room_taken') return say(labels.errors.roomTaken);
  if (code === 'already_holding') return say(labels.alreadyHolding, true);
  if (
    Array.isArray(errors) &&
    errors.some((e) => e.field === 'moveIn' && e.code === 'out_of_range')
  ) {
    return say(labels.errors.dateRefused);
  }
  if (status === 403) return say(labels.notTenant);
  if (status === 404) return say(labels.errors.roomGone);
  return say(labels.errors.failed);
}
