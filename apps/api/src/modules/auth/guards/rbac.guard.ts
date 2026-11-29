import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, ROLES_KEY } from '../../../common/decorators/auth.decorators';
import type { TenantAwareRequest } from './tenant.guard';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<string[] | undefined>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length && !requiredPermissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    const platformRoles = request.user?.platformRoles ?? [];
    const platformPermissions = request.user?.platformPermissions ?? [];
    const tenantRole = request.tenantContext?.memberRoleCode;
    const tenantPermissions = request.tenantContext?.permissions ?? [];

    if (requiredRoles?.length) {
      const hasRole = requiredRoles.some(
        (role) => platformRoles.includes(role) || tenantRole === role,
      );
      if (!hasRole) {
        throw new ForbiddenException('Insufficient role privileges');
      }
    }

    if (requiredPermissions?.length) {
      const isSuperAdmin = platformRoles.includes('SUPER_ADMIN');
      const effectivePermissions = new Set([...platformPermissions, ...tenantPermissions]);
      const hasPermissions =
        isSuperAdmin || requiredPermissions.every((perm) => effectivePermissions.has(perm));
      if (!hasPermissions) {
        throw new ForbiddenException('Insufficient permission privileges');
      }
    }

    return true;
  }
}
