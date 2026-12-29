import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { User } from '../users/user.js';

/** 403 for anyone but a tenant. runs after the global authentication guard set request.user */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: User | null }>();
    return request.user?.role === 'tenant';
  }
}
