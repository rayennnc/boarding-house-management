import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';
import type { SignIn, SignUp } from './auth.schemas.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async register({ name, email, password }: SignUp): Promise<User> {
    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash });

    // a 409 reveals that the address has an account. accepted for now: answering every sign-up the same way needs email, which this app does not send yet
    if (!user) throw new ConflictException('Email already registered');
    return user;
  }

  async verifyCredentials({ email, password }: SignIn): Promise<User> {
    const found = await this.users.findCredentials(email);
    // with no account, verify() checks a dummy hash, so timing does not tell email apart
    const valid = await this.hasher.verify(password, found?.passwordHash);
    if (!found || !valid)
      throw new UnauthorizedException('Invalid email or password');
    return found.user;
  }
}
