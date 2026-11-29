import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export interface RequestUser {
  userId: string;
  email: string;
  platformRoles: string[];
  platformPermissions: string[];
}

export const ROLES_KEY = 'shn_roles';
export const PERMISSIONS_KEY = 'shn_permissions';

export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser => {
    const request = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    if (!request.user) {
      throw new Error('Authenticated user missing on request');
    }
    return request.user;
  },
);
