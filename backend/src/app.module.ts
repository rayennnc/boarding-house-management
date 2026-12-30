import { Module } from '@nestjs/common';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import {
  minutes,
  normalizeIp,
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { accountEmail } from './auth/account-email.js';
import { AuthModule } from './auth/auth.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { CodedValidationPipe } from './common/coded-validation.pipe.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { PropertiesModule } from './properties/properties.module.js';

@Module({
  imports: [
    // counts per email and client address, only where a request body names an email.
    // the counters live in memory. a per-address limit is added before deployment.
    ThrottlerModule.forRoot([
      {
        name: 'account',
        ttl: minutes(15),
        limit: 5,
        skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
        getTracker: (request) =>
          `${accountEmail(request)}|${normalizeIp(request.ip as string)}`,
      },
    ]),
    AuthenticationModule.forRoot({
      session: { absoluteTtl: '8h', idleTtl: '30m' },
    }),
    DatabaseModule,
    HealthModule,
    PropertiesModule,
    AuthModule,
    BookingsModule,
  ],
  providers: [
    // validates every @Body({ schema }) against its Zod schema.
    { provide: APP_PIPE, useValue: new CodedValidationPipe() },
    // a guard of the root module runs before the authentication guard.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
