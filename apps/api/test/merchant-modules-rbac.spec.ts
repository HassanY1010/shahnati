import { INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AutomationController } from '../src/modules/automation/automation.controller';
import { AutomationService } from '../src/modules/automation/automation.service';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard';
import { RbacGuard } from '../src/modules/auth/guards/rbac.guard';
import { TenantGuard } from '../src/modules/auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../src/modules/auth/interceptors/tenant-context.interceptor';
import { LoyaltyController } from '../src/modules/loyalty/loyalty.controller';
import { LoyaltyService } from '../src/modules/loyalty/loyalty.service';
import { ProductsController } from '../src/modules/products/products.controller';
import { ProductsService } from '../src/modules/products/products.service';
import { TicketsController } from '../src/modules/tickets/tickets.controller';
import { TicketsService } from '../src/modules/tickets/tickets.service';
import { WarehousesController } from '../src/modules/warehouses/warehouses.controller';
import { WarehousesService } from '../src/modules/warehouses/warehouses.service';

describe('Merchant Modules RBAC & Tenant Isolation', () => {
  let app: INestApplication;
  let currentUser: {
    userId: string;
    platformRoles: string[];
    activeMerchantId: string;
    permissions: string[];
  };

  const mockWarehousesService = {
    list: jest.fn((merchantId: string) => [{ id: 'w1', merchantId, name: 'Riyadh WH' }]),
    create: jest.fn((merchantId: string, dto: Record<string, unknown>) => ({ id: 'w2', merchantId, ...dto })),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockProductsService = {
    list: jest.fn((merchantId: string) => [{ id: 'p1', merchantId, sku: 'SKU-1' }]),
    create: jest.fn((merchantId: string, dto: Record<string, unknown>) => ({ id: 'p2', merchantId, ...dto })),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockAutomationService = {
    list: jest.fn((merchantId: string) => [{ id: 'a1', merchantId, name: 'Auto-SMSA' }]),
    create: jest.fn(),
    toggle: jest.fn(),
    remove: jest.fn(),
  };

  const mockLoyaltyService = {
    getSummary: jest.fn((merchantId: string) => ({ merchantId, pointsBalance: 100 })),
    redeem: jest.fn(),
  };

  const mockTicketsService = {
    list: jest.fn((merchantId: string) => [{ id: 't1', merchantId, subject: 'Help' }]),
    create: jest.fn((merchantId: string, userId: string, dto: Record<string, unknown>) => ({
      id: 't2',
      merchantId,
      createdByUserId: userId,
      ...dto,
    })),
    close: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        WarehousesController,
        ProductsController,
        AutomationController,
        LoyaltyController,
        TicketsController,
      ],
      providers: [
        Reflector,
        { provide: WarehousesService, useValue: mockWarehousesService },
        { provide: ProductsService, useValue: mockProductsService },
        { provide: AutomationService, useValue: mockAutomationService },
        { provide: LoyaltyService, useValue: mockLoyaltyService },
        { provide: TicketsService, useValue: mockTicketsService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: { switchToHttp: () => { getRequest: () => Record<string, unknown> } }) => {
          const req = ctx.switchToHttp().getRequest();
          req.user = currentUser;
          req.tenantContext = { merchantId: currentUser.activeMerchantId }; req.currentUser = currentUser;
          return true;
        },
      })
      .overrideGuard(TenantGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RbacGuard)
      .useValue({
        canActivate: (ctx: {
          getHandler: () => unknown;
          getClass: () => unknown;
        }) => {
          const reflector = new Reflector();
          const required =
            reflector.getAllAndOverride<string[]>('shn_permissions', [
              ctx.getHandler(),
              ctx.getClass(),
            ]) ?? [];
          if (required.length === 0) return true;
          return required.some((p) => currentUser.permissions.includes(p));
        },
      })
      .overrideInterceptor(TenantContextInterceptor)
      .useValue({
        intercept: (_ctx: unknown, next: { handle: () => unknown }) => next.handle(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('MERCHANT_STAFF can read warehouses and products, and open tickets', async () => {
    currentUser = {
      userId: 'staff-1',
      platformRoles: [],
      activeMerchantId: 'merchant-A',
      permissions: ['tenant:read', 'stores:read', 'orders:read', 'orders:create'],
    };

    await request(app.getHttpServer()).get('/warehouses').expect(200);
    await request(app.getHttpServer()).get('/products').expect(200);
    await request(app.getHttpServer()).get('/tickets').expect(200);
    expect(mockWarehousesService.list).toHaveBeenCalledWith('merchant-A', undefined);
  });

  it('MERCHANT_STAFF is blocked (403) from automation, loyalty, inventory adjust, and mutating products/warehouses', async () => {
    currentUser = {
      userId: 'staff-1',
      platformRoles: [],
      activeMerchantId: 'merchant-A',
      permissions: ['tenant:read', 'stores:read', 'orders:read', 'orders:create'],
    };

    await request(app.getHttpServer()).get('/automation').expect(403);
    await request(app.getHttpServer()).get('/loyalty').expect(403);
    await request(app.getHttpServer()).post('/loyalty/redeem').send({ points: 10 }).expect(403);
    await request(app.getHttpServer()).post('/products').send({ sku: 'S1', name: 'P1' }).expect(403);
    await request(app.getHttpServer()).patch('/products/p1').send({ name: 'P2' }).expect(403);
    await request(app.getHttpServer()).delete('/warehouses/w1').expect(403);
    await request(app.getHttpServer()).delete('/products/p1').expect(403);
  });

  it('MERCHANT owner can access automation and loyalty within their own tenant', async () => {
    currentUser = {
      userId: 'owner-1',
      platformRoles: [],
      activeMerchantId: 'merchant-B',
      permissions: ['tenant:read', 'tenant:update', 'analytics:read', 'stores:read'],
    };

    await request(app.getHttpServer()).get('/automation').expect(200);
    await request(app.getHttpServer()).get('/loyalty').expect(200);
    expect(mockAutomationService.list).toHaveBeenCalledWith('merchant-B');
    expect(mockLoyaltyService.getSummary).toHaveBeenCalledWith('merchant-B');
  });
});
