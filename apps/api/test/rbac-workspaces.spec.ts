import 'reflect-metadata';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, ROLES_KEY } from '../src/common/decorators/auth.decorators';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AdminAnalyticsController } from '../src/modules/analytics/admin-analytics.controller';
import { RbacGuard } from '../src/modules/auth/guards/rbac.guard';
import { AdminFinanceController } from '../src/modules/finance/admin-finance.controller';
import { AdminSubscriptionsController } from '../src/modules/subscriptions/admin-subscriptions.controller';

function makeExecutionContext(
  handler: object,
  controllerClass: object,
  user: {
    userId: string;
    email: string;
    platformRoles: string[];
    platformPermissions: string[];
  },
  tenantContext?: {
    userId: string;
    merchantId: string;
    memberRoleCode: string;
    permissions: string[];
    isOwner: boolean;
  },
) {
  const request = { user, tenantContext };
  return {
    getHandler: () => handler,
    getClass: () => controllerClass,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as Parameters<RbacGuard['canActivate']>[0];
}

describe('RBAC Workspaces & Role Separation', () => {
  const reflector = new Reflector();
  const guard = new RbacGuard(reflector);

  it('enforces @Roles(SUPER_ADMIN) on AdminFinanceController and AdminSubscriptionsController', () => {
    expect(reflector.get<string[]>(ROLES_KEY, AdminFinanceController)).toEqual(['SUPER_ADMIN']);
    expect(reflector.get<string[]>(ROLES_KEY, AdminSubscriptionsController)).toEqual(['SUPER_ADMIN']);
    expect(reflector.get<string[]>(ROLES_KEY, AdminController)).toEqual(['SUPER_ADMIN', 'ADMIN']);
    expect(reflector.get<string[]>(ROLES_KEY, AdminAnalyticsController)).toEqual([
      'SUPER_ADMIN',
      'ADMIN',
    ]);
  });

  it('allows SUPER_ADMIN on AdminFinanceController', () => {
    const ctx = makeExecutionContext(
      AdminFinanceController.prototype.listWallets,
      AdminFinanceController,
      {
        userId: 'u-sa',
        email: 'sa@shahnati.sa',
        platformRoles: ['SUPER_ADMIN'],
        platformPermissions: ['admin:finance:read'],
      },
    );
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies ADMIN on AdminFinanceController even if ADMIN somehow holds admin:finance:read permission', () => {
    const ctx = makeExecutionContext(
      AdminFinanceController.prototype.listWallets,
      AdminFinanceController,
      {
        userId: 'u-admin',
        email: 'admin@shahnati.sa',
        platformRoles: ['ADMIN'],
        platformPermissions: ['admin:finance:read'], // Permission without SUPER_ADMIN role
      },
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('denies ADMIN on AdminSubscriptionsController', () => {
    const ctx = makeExecutionContext(
      AdminSubscriptionsController.prototype.listPlans,
      AdminSubscriptionsController,
      {
        userId: 'u-admin',
        email: 'admin@shahnati.sa',
        platformRoles: ['ADMIN'],
        platformPermissions: ['admin:subscriptions:read'],
      },
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('allows ADMIN on AdminController and AdminAnalyticsController', () => {
    const ctx = makeExecutionContext(
      AdminController.prototype.listMerchants,
      AdminController,
      {
        userId: 'u-admin',
        email: 'admin@shahnati.sa',
        platformRoles: ['ADMIN'],
        platformPermissions: ['admin:merchants:read'],
      },
    );
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies MERCHANT on AdminController', () => {
    const ctx = makeExecutionContext(
      AdminController.prototype.listMerchants,
      AdminController,
      {
        userId: 'u-merchant',
        email: 'm@store.sa',
        platformRoles: [],
        platformPermissions: [],
      },
      {
        userId: 'u-merchant',
        merchantId: 'm-1',
        memberRoleCode: 'MERCHANT',
        permissions: ['tenant:read', 'finance:manage'],
        isOwner: true,
      },
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('denies MERCHANT_STAFF on finance:manage and tenant:members:create while allowing shipments:create', () => {
    const staffUser = {
      userId: 'u-staff',
      email: 'staff@store.sa',
      platformRoles: [],
      platformPermissions: [],
    };
    const staffTenant = {
      userId: 'u-staff',
      merchantId: 'm-1',
      memberRoleCode: 'MERCHANT_STAFF',
      permissions: ['tenant:read', 'shipments:read', 'shipments:create', 'orders:read', 'orders:create'],
      isOwner: false,
    };

    class DummyFinance {
      topup() {}
    }
    Reflect.defineMetadata(PERMISSIONS_KEY, ['finance:manage'], DummyFinance.prototype.topup);
    expect(() =>
      guard.canActivate(makeExecutionContext(DummyFinance.prototype.topup, DummyFinance, staffUser, staffTenant)),
    ).toThrow(ForbiddenException);

    class DummyMembers {
      addMember() {}
    }
    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      ['tenant:members:create'],
      DummyMembers.prototype.addMember,
    );
    expect(() =>
      guard.canActivate(
        makeExecutionContext(DummyMembers.prototype.addMember, DummyMembers, staffUser, staffTenant),
      ),
    ).toThrow(ForbiddenException);

    class DummyShipments {
      create() {}
    }
    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      ['shipments:create'],
      DummyShipments.prototype.create,
    );
    expect(
      guard.canActivate(
        makeExecutionContext(DummyShipments.prototype.create, DummyShipments, staffUser, staffTenant),
      ),
    ).toBe(true);
  });
});
