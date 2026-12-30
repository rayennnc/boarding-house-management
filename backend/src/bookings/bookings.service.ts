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

const REFUSALS: Record<Refusal, () => Error> = {
  'room-not-found': () => new NotFoundException('Room not found'),
  'date-out-of-range': () =>
    new BadRequestException(
      `moveIn must be from today to ${MAX_DAYS_AHEAD} days ahead`,
    ),
  'room-taken': () => new ConflictException('This room is already booked'),
  'already-holding': () =>
    new ConflictException('You already have a pending booking'),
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
