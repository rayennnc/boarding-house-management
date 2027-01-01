import { describe, expect, it } from 'vitest';
import { getDictionary } from '../i18n/dictionaries';
import { bookingError } from './booking-errors';

const labels = getDictionary('en').booking;

describe('bookingError', () => {
  // the codes of the API's database test (backend/test/db/bookings.db-spec.ts)
  it.each([
    [409, { code: 'room_taken' }, labels.errors.roomTaken],
    [409, { code: 'already_holding' }, labels.alreadyHolding],
    [
      400,
      { errors: [{ field: 'moveIn', code: 'out_of_range' }] },
      labels.errors.dateRefused,
    ],
    [403, { message: 'Forbidden' }, labels.notTenant],
    [404, { message: 'Room not found' }, labels.errors.roomGone],
  ])('has its own message for %i %j', (status, body, message) => {
    expect(bookingError(status, body, labels).message).toBe(message);
  });

  it('points to the bookings only when one is already waiting', () => {
    expect(
      bookingError(409, { code: 'already_holding' }, labels).seeBookings,
    ).toBe(true);
    expect(bookingError(409, { code: 'room_taken' }, labels).seeBookings).toBe(
      false,
    );
  });

  it.each([
    [400, null],
    [400, { errors: [{ field: 'roomId', code: 'invalid_format' }] }],
    [409, { message: 'This room is already booked' }],
    [500, '<html>'],
  ])('falls back to a general message for %i %j', (status, body) => {
    expect(bookingError(status, body, labels).message).toBe(
      labels.errors.failed,
    );
  });
});
