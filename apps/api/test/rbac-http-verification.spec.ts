import 'reflect-metadata';
import { ForbiddenException, type INestApplication, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AdminService } from '../src/modules/admin/admin.service';
import { AdminAnalyticsController } from '../src/modules/analytics/admin-analytics.controller';
import { AnalyticsService } from '../src/modules/analytics/analytics.service';
import { ReportsService } from '../src/modules/analytics/reports.service';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard';
import { RbacGuard } from '../src/modules/auth/guards/rbac.guard';
import { TenantGuard } from '../src/modules/auth/guards/tenant.guard';
import { AdminFinanceController } from '../src/modules/finance/admin-finance.controller';
import { CodService } from '../src/modules/finance/cod.service';
import { FinanceController } from '../src/modules/finance/finance.controller';
import { LedgerService } from '../src/modules/finance/ledger.service';
import { ReconciliationService } from '../src/modules/finance/reconciliation.service';
import { ReturnsFinanceService } from '../src/modules/finance/returns-finance.service';
import { SettlementService } from '../src/modules/finance/settlement.service';
import { WalletService } from '../src/modules/finance/wallet.service';
import { MembersController } from '../src/modules/merchants/members.controller';
import { MembersService } from '../src/modules/merchants/members.service';
import { MerchantsController } from '../src/modules/merchants/merchants.controller';
import { MerchantsService } from '../src/modules/merchants/merchants.service';
import { ShipmentsController } from '../src/modules/shipments/shipments.controller';
import { ShipmentsService } from '../src/modules/shipments/shipments.service';
import { AdminSubscriptionsController } from '../src/modules/subscriptions/admin-subscriptions.controller';
import { SubscriptionsService } from '../src/modules/subscriptions/subscriptions.service';

const TOKENS: Record<
  string,
  { userId: string; email: string; platformRoles: string[]; platformPermissions: string[] }
> = {
  'token-super-admin': {
    userId: 'u-sa',
    email: 'sa@shahnati.sa',
    platformRoles: ['SUPER_ADMIN'],
    platformPermissions: [
      'admin:finance:read',
      'admin:subscriptions:read',
      'admin:analytics:read',
      'admin:merchants:read',
      'admin:audit:read',
    ],
  },
  'token-admin': {
    userId: 'u-admin',
    email: 'admin@shahnati.sa',
    platformRoles: ['ADMIN'],
    platformPermissions: [
      'admin:analytics:read',
      'admin:merchants:read',
      'admin:audit:read',
    ],
  },
  'token-admin-with-fin-perm': {
    userId: 'u-admin-escalated',
    email: 'admin2@shahnati.sa',
    platformRoles: ['ADMIN'],
    // Even if someone injected admin:finance:read permission, missing SUPER_ADMIN role must fail!
    platformPermissions: ['admin:finance:read', 'admin:subscriptions:read'],
  },
  'token-merchant-a': {
    userId: 'u-merchant-a',
    email: 'merchant-a@store.sa',
    platformRoles: [],
    platformPermissions: [],
  },
  'token-staff-a': {
    userId: 'u-staff-a',
    email: 'staff-a@store.sa',
    platformRoles: [],
    platformPermissions: [],
  },
  'token-multi-merchant': {
    userId: 'u-multi',
    email: 'multi@store.sa',
    platformRoles: [],
    platformPermissions: [],
  },
};

const MEMBERSHIPS: Array<{
  userId: string;
  merchantId: string;
  isOwner: boolean;
  roleCode: string;
  permissions: string[];
}> = [
  {
    userId: 'u-merchant-a',
    merchantId: 'merchant-a',
    isOwner: true,
    roleCode: 'MERCHANT',
    permissions: [
      'tenant:read',
      'tenant:update',
      'tenant:members:read',
      'tenant:members:create',
      'finance:read',
      'finance:manage',
      'shipments:read',
      'shipments:create',
    ],
  },
  {
    userId: 'u-staff-a',
    merchantId: 'merchant-a',
    isOwner: false,
    roleCode: 'MERCHANT_STAFF',
    permissions: ['tenant:read', 'shipments:read', 'shipments:create', 'orders:read'],
  },
  {
    userId: 'u-multi',
    merchantId: 'merchant-a',
    isOwner: true,
    roleCode: 'MERCHANT',
    permissions: ['tenant:read', 'shipments:read'],
  },
  {
    userId: 'u-multi',
    merchantId: 'merchant-b',
    isOwner: false,
    roleCode: 'MERCHANT_STAFF',
    permissions: ['tenant:read', 'shipments:read'],
  },
];

describe('RBAC & Tenant Isolation HTTP Verification', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const prismaMock = {
      wallet: { findMany: jest.fn().mockResolvedValue([]) },
      ledgerAccount: { findMany: jest.fn().mockResolvedValue([]) },
      journalEntry: { findMany: jest.fn().mockResolvedValue([]), count: jest.fn().mockResolvedValue(0) },
      merchantMember: {
        findMany: jest.fn().mockImplementation(({ where }: { where: { userId: string } }) => {
          return Promise.resolve(
            MEMBERSHIPS.filter((m) => m.userId === where.userId).map((m) => ({
              merchantId: m.merchantId,
              isOwner: m.isOwner,
              role: {
                code: m.roleCode,
                rolePermissions: m.permissions.map((p) => ({ permission: { code: p } })),
              },
            })),
          );
        }),
        findFirst: jest.fn().mockImplementation(
          ({ where }: { where: { userId: string; merchantId: string } }) => {
            const found = MEMBERSHIPS.find(
              (m) => m.userId === where.userId && m.merchantId === where.merchantId,
            );
            if (!found) return Promise.resolve(null);
            return Promise.resolve({
              merchantId: found.merchantId,
              isOwner: found.isOwner,
              role: {
                code: found.roleCode,
                rolePermissions: found.permissions.map((p) => ({ permission: { code: p } })),
              },
            });
          },
        ),
      },
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [
        AdminFinanceController,
        AdminSubscriptionsController,
        AdminAnalyticsController,
        AdminController,
        MerchantsController,
        MembersController,
        FinanceController,
        ShipmentsController,
      ],
      providers: [
        Reflector,
        RbacGuard,
        TenantGuard,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AdminService, useValue: { listMerchants: jest.fn().mockResolvedValue({ items: [] }), listAuditLogs: jest.fn().mockResolvedValue({ items: [] }) } },
        { provide: AnalyticsService, useValue: { getAdminOverview: jest.fn().mockResolvedValue({ ok: true }) } },
        { provide: ReportsService, useValue: {} },
        { provide: LedgerService, useValue: {} },
        { provide: CodService, useValue: {} },
        { provide: ReconciliationService, useValue: {} },
        { provide: SettlementService, useValue: {} },
        { provide: ReturnsFinanceService, useValue: {} },
        { provide: WalletService, useValue: { getWalletSummary: jest.fn().mockResolvedValue({ availableBalance: '0.00' }), topupWallet: jest.fn().mockResolvedValue({ ok: true }) } },
        { provide: SubscriptionsService, useValue: { listPlans: jest.fn().mockResolvedValue([]) } },
        { provide: MerchantsService, useValue: { getCurrentMerchant: jest.fn().mockResolvedValue({ id: 'merchant-a' }) } },
        { provide: MembersService, useValue: { listMembers: jest.fn().mockResolvedValue({ items: [] }) } },
        { provide: ShipmentsService, useValue: { listShipments: jest.fn().mockResolvedValue({ items: [] }) } },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: { switchToHttp: () => { getRequest: () => { headers: Record<string, string>; user?: unknown } } }) => {
          const req = ctx.switchToHttp().getRequest();
          const auth = req.headers.authorization;
          if (!auth || !auth.startsWith('Bearer ')) {
            throw new UnauthorizedException('Missing token');
          }
          const token = auth.slice(7);
          const user = TOKENS[token];
          if (!user) {
            throw new UnauthorizedException('Invalid token');
          }
          req.user = user;
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Unauthenticated Requests (401)', () => {
    it('returns 401 on /admin/finance/wallets, /admin/merchants, /finance/wallet, /shipments', async () => {
      await request(app.getHttpServer()).get('/admin/finance/wallets').expect(401);
      await request(app.getHttpServer()).get('/admin/merchants').expect(401);
      await request(app.getHttpServer()).get('/finance/wallet').expect(401);
      await request(app.getHttpServer()).get('/shipments').expect(401);
    });
  });

  describe('2. Platform Roles (SUPER_ADMIN vs ADMIN)', () => {
    it('SUPER_ADMIN accesses /admin/finance/wallets, /admin/subscriptions/plans, /admin/analytics/overview, /admin/audit-logs -> 200', async () => {
      await request(app.getHttpServer())
        .get('/admin/finance/wallets')
        .set('Authorization', 'Bearer token-super-admin')
        .expect(200);
      await request(app.getHttpServer())
        .get('/admin/subscriptions/plans')
        .set('Authorization', 'Bearer token-super-admin')
        .expect(200);
      await request(app.getHttpServer())
        .get('/admin/analytics/overview')
        .set('Authorization', 'Bearer token-super-admin')
        .expect(200);
      await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', 'Bearer token-super-admin')
        .expect(200);
    });

    it('ADMIN accesses /admin/merchants, /admin/analytics/overview, /admin/audit-logs -> 200', async () => {
      await request(app.getHttpServer())
        .get('/admin/merchants')
        .set('Authorization', 'Bearer token-admin')
        .expect(200);
      await request(app.getHttpServer())
        .get('/admin/analytics/overview')
        .set('Authorization', 'Bearer token-admin')
        .expect(200);
      await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', 'Bearer token-admin')
        .expect(200);
    });

    it('ADMIN is denied (403) on /admin/finance/wallets and /admin/subscriptions/plans even with permission', async () => {
      await request(app.getHttpServer())
        .get('/admin/finance/wallets')
        .set('Authorization', 'Bearer token-admin')
        .expect(403);
      await request(app.getHttpServer())
        .get('/admin/finance/wallets')
        .set('Authorization', 'Bearer token-admin-with-fin-perm')
        .expect(403);
      await request(app.getHttpServer())
        .get('/admin/subscriptions/plans')
        .set('Authorization', 'Bearer token-admin-with-fin-perm')
        .expect(403);
    });
  });

  describe('3. Tenant Roles (MERCHANT vs MERCHANT_STAFF)', () => {
    it('MERCHANT accesses /merchant, /merchant/members, /finance/wallet, /shipments -> 200', async () => {
      await request(app.getHttpServer())
        .get('/merchant')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(200);
      await request(app.getHttpServer())
        .get('/merchant/members')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(200);
      await request(app.getHttpServer())
        .get('/finance/wallet')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(200);
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(200);
    });

    it('MERCHANT is denied (403) on /admin/merchants and /admin/finance/wallets', async () => {
      await request(app.getHttpServer())
        .get('/admin/merchants')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(403);
      await request(app.getHttpServer())
        .get('/admin/finance/wallets')
        .set('Authorization', 'Bearer token-merchant-a')
        .expect(403);
    });

    it('MERCHANT_STAFF accesses /shipments -> 200, but is denied (403) on /finance/wallet, /finance/wallet/topup, /merchant/members', async () => {
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-staff-a')
        .expect(200);
      await request(app.getHttpServer())
        .get('/finance/wallet')
        .set('Authorization', 'Bearer token-staff-a')
        .expect(403);
      await request(app.getHttpServer())
        .post('/finance/wallet/topup')
        .set('Authorization', 'Bearer token-staff-a')
        .send({ amount: 100 })
        .expect(403);
      await request(app.getHttpServer())
        .get('/merchant/members')
        .set('Authorization', 'Bearer token-staff-a')
        .expect(403);
    });
  });

  describe('4. Tenant Isolation & Store Switching', () => {
    it('Merchant A and Staff A are denied (403) when spoofing X-Merchant-Id: merchant-b', async () => {
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-merchant-a')
        .set('X-Merchant-Id', 'merchant-b')
        .expect(403);
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-staff-a')
        .set('X-Merchant-Id', 'merchant-b')
        .expect(403);
    });

    it('Multi-merchant user switches between merchant-a and merchant-b (200), but denied on merchant-c (403)', async () => {
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-multi-merchant')
        .set('X-Merchant-Id', 'merchant-a')
        .expect(200);
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-multi-merchant')
        .set('X-Merchant-Id', 'merchant-b')
        .expect(200);
      await request(app.getHttpServer())
        .get('/shipments')
        .set('Authorization', 'Bearer token-multi-merchant')
        .set('X-Merchant-Id', 'merchant-c')
        .expect(403);
    });
  });
});
