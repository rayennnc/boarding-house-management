import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public, SignInService } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import type { User } from '../users/user.js';
import {
  signInSchema,
  signUpSchema,
  type SignIn,
  type SignUp,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly signInService: SignInService,
  ) {}

  // each sign-up names a new address, so the per-account limit would only punish someone
  // retrying a weak password. The per-address limit planned before deployment covers this.
  @SkipThrottle({ account: true })
  @Post('sign-up')
  async signUp(@Body({ schema: signUpSchema }) body: SignUp): Promise<User> {
    const user = await this.auth.register(body);
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignIn): Promise<User> {
    const user = await this.auth.verifyCredentials(body);
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }
}
