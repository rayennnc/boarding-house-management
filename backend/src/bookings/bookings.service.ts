import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { BookingDto } from './booking.dto.js';
import type { NewBooking } from './booking.schemas.js';
import {
  BookingsRepository,
  MAX_DAYS_AHEAD,
  type Refusal,
} from './bookings.repository.js';

// a client tells the two conflicts apart by `code`, never by the English message
const conflict = (message: string, code: 'room_taken' | 'already_holding') =>
  new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message,
    code,
  });

const REFUSALS: Record<Refusal, () => Error> = {
  'room-not-found': () => new NotFoundException('Room not found'),
  // the same shape as a 400 of the validation pipe
  'date-out-of-range': () =>
    new BadRequestException({
      statusCode: 400,
      error: 'Bad Request',
      message: `moveIn must be from today to ${MAX_DAYS_AHEAD} days ahead`,
      errors: [{ field: 'moveIn', code: 'out_of_range' }],
    }),
  'room-taken': () => conflict('This room is already booked', 'room_taken'),
  'already-holding': () =>
    conflict('You already have a pending booking', 'already_holding'),
};

@Injectable()
export class BookingsService {
  constructor(private readonly bookings: BookingsRepository) {}

  async book(
    tenantId: string,
    { roomId, moveIn }: NewBooking,
  ): Promise<BookingDto> {
    const result = await this.bookings.hold(tenantId, roomId, moveIn);
    if (typeof result === 'string') throw REFUSALS[result]();
    return result;
  }

  list(tenantId: string): Promise<BookingDto[]> {
    return this.bookings.findByTenant(tenantId);
  }
}
