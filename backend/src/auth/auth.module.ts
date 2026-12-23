import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { MeController } from './me.controller.js';
import { PgSessionStore } from './pg-session-store.js';
import { SessionAuth } from './session-auth.js';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [AuthController, MeController],
  providers: [AuthService, SessionAuth, PgSessionStore],
})
export class AuthModule {}
