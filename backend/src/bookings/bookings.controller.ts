import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { TenantGuard } from '../auth/tenant.guard.js';
import type { User } from '../users/user.js';
import type { BookingDto } from './booking.dto.js';
import { bookingSchema, type NewBooking } from './booking.schemas.js';
import { BookingsService } from './bookings.service.js';

@Controller('bookings')
@UseGuards(TenantGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  book(
    @CurrentUser() user: User,
    @Body({ schema: bookingSchema }) body: NewBooking,
  ): Promise<BookingDto> {
    return this.bookings.book(user.id, body);
  }

  @Get()
  list(@CurrentUser() user: User): Promise<BookingDto[]> {
    return this.bookings.list(user.id);
  }
}
