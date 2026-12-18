import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AnalyticsModule } from '../src/modules/analytics/analytics.module';
import { sanitizeCsvCell } from '../src/modules/analytics/reports.service';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { StoresModule } from '../src/modules/stores/stores.module';
import { SubscriptionsModule } from '../src/modules/subscriptions/subscriptions.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { QueueModule } from '../src/queue/queue.module';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 12: Analytics & Reports PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminToken: string;
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validate: validateEnv,
          ignoreEnvFile: true,
        }),
        PrismaModule,
        StorageModule,
        QueueModule,
        AuditModule,
        AuthModule,
        StoresModule,
        OrdersModule,
        CarriersModule,
        SubscriptionsModule,
        AnalyticsModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);

    await prisma.reportExportJob.deleteMany();
    await prisma.subscriptionPayment.deleteMany();
    await prisma.subscriptionInvoice.deleteMany();
    await prisma.subscriptionHistory.deleteMany();
    await prisma.merchantSubscription.deleteMany();
    await prisma.subscriptionPlan.deleteMany();
    await prisma.returnRefund.deleteMany();
    await prisma.returnLabel.deleteMany();
    await prisma.returnStatusHistory.deleteMany();
    await prisma.returnItem.deleteMany();
    await prisma.returnRequest.deleteMany();
    await prisma.codCollection.deleteMany();
    await prisma.settlement.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.shipment.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.userRole.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();

    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p12-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Analytics Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p12-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Analytics Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p12-admin@shahnati.sa',
        password: 'AdminPass#2026',
        fullName: 'Platform Admin',
        merchantName: 'Admin Org',
      })
      .expect(201);
    const adminUserId = regAdmin.body.user.id as string;
    const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
    await prisma.userRole.create({
      data: { userId: adminUserId, roleId: superAdminRole.id },
    });
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'p12-admin@shahnati.sa', password: 'AdminPass#2026' })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;
  }, 30000);

  afterAll(async () => {
    await prisma.reportExportJob.deleteMany();
    await prisma.subscriptionPayment.deleteMany();
    await prisma.subscriptionInvoice.deleteMany();
    await prisma.subscriptionHistory.deleteMany();
    await prisma.merchantSubscription.deleteMany();
    await prisma.subscriptionPlan.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await app.close();
  }, 15000);

  it('computes accurate merchant & admin analytics from PostgreSQL, enforces tenant isolation, RBAC, date filters, CSV injection guard, and private export download isolation', async () => {
    // Seed real orders for Merchant A (including formula-injection payload in orderNumber)
    const storeA = await prisma.store.create({
      data: { merchantId: merchantAId, name: 'Store A', platform: 'MANUAL' },
    });
    const order1 = await prisma.order.create({
      data: {
        merchantId: merchantAId,
        storeId: storeA.id,
        orderNumber: '=CMD|calc!A0',
        status: 'READY_FOR_SHIPPING',
        paymentMethod: 'COD',
        subtotal: '100.00',
        totalAmount: '115.00',
        currency: 'SAR',
      },
    });
    await prisma.order.create({
      data: {
        merchantId: merchantAId,
        storeId: storeA.id,
        orderNumber: 'ORD-A-2',
        status: 'PENDING',
        paymentMethod: 'PREPAID',
        subtotal: '50.00',
        totalAmount: '50.00',
        currency: 'SAR',
      },
    });

    // Wallet for Merchant A
    await prisma.wallet.create({
      data: {
        merchantId: merchantAId,
        availableBalance: '250.50',
        pendingCodBalance: '115.00',
        reservedBalance: '10.00',
        currency: 'SAR',
      },
    });

    // Merchant A analytics overview
    const ovA = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview?preset=last_30_days')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(ovA.body.orders.total).toBe(2);
    expect(ovA.body.orders.completed).toBe(1);
    expect(ovA.body.orders.new).toBe(1);
    expect(ovA.body.wallet.availableBalance).toBe('250.50');
    expect(ovA.body.wallet.pendingCodBalance).toBe('115.00');

    // Tenant isolation: Merchant B sees 0 orders even if trying to spoof merchantId query param
    const ovB = await request(app.getHttpServer())
      .get(`/api/v1/analytics/overview?preset=last_30_days&merchantId=${merchantAId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(400); // forbidNonWhitelisted rejects unknown merchantId param!
    expect(ovB.status).toBe(400);

    const ovBClean = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview?preset=last_30_days')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(ovBClean.body.orders.total).toBe(0);
    expect(ovBClean.body.wallet.availableBalance).toBe('0.00');

    // RBAC: Merchant cannot access Admin analytics or Admin reports (403)
    await request(app.getHttpServer())
      .get('/api/v1/admin/analytics/overview')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/admin/reports/PLATFORM_OVERVIEW')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    // Date range validation: oversized range > 366 days rejected (400)
    await request(app.getHttpServer())
      .get('/api/v1/analytics/overview?preset=custom&startDate=2024-01-01&endDate=2026-01-01')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(400);

    // Admin analytics separates OPEN invoices from collected SubscriptionPayment revenue
    const plan = await prisma.subscriptionPlan.create({
      data: {
        code: 'P12_PLAN',
        nameAr: 'خطة',
        nameEn: 'Plan',
        price: '100.00',
        billingCycle: 'MONTHLY',
      },
    });
    const sub = await prisma.merchantSubscription.create({
      data: {
        merchantId: merchantAId,
        planId: plan.id,
        status: 'PAST_DUE',
        billingCycle: 'MONTHLY',
        planSnapshot: { code: 'P12_PLAN' },
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 86400_000),
      },
    });
    await prisma.subscriptionInvoice.create({
      data: {
        merchantId: merchantAId,
        subscriptionId: sub.id,
        invoiceNumber: 'INV-P12-OPEN',
        status: 'OPEN',
        planCode: 'P12_PLAN',
        planNameAr: 'خطة',
        planNameEn: 'Plan',
        periodStart: new Date(),
        periodEnd: new Date(Date.now() + 30 * 86400_000),
        subtotal: '100.00',
        totalAmount: '100.00',
        dueAt: new Date(),
      },
    });

    const adminOv = await request(app.getHttpServer())
      .get('/api/v1/admin/analytics/overview?preset=last_30_days')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    // OPEN invoice is NOT counted as collectedRevenue!
    expect(adminOv.body.subscriptionRevenue.collectedRevenue).toBe('0.00');
    expect(adminOv.body.subscriptionRevenue.pendingInvoicesAmount).toBe('100.00');

    // CSV Formula Injection sanitization
    expect(sanitizeCsvCell('=CMD|calc!A0')).toBe("'=CMD|calc!A0");
    expect(sanitizeCsvCell('+SUM(1,2)')).toBe('"\'+SUM(1,2)"');

    // Report export CSV + idempotency + cross-tenant download isolation
    const exp1 = await request(app.getHttpServer())
      .post('/api/v1/reports/exports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p12-exp-1')
      .send({ reportType: 'ORDERS', format: 'CSV', preset: 'last_30_days' })
      .expect(201);
    const exp2 = await request(app.getHttpServer())
      .post('/api/v1/reports/exports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p12-exp-1')
      .send({ reportType: 'ORDERS', format: 'CSV', preset: 'last_30_days' })
      .expect(201);
    expect(exp2.body.id).toBe(exp1.body.id);
    expect(exp1.body.status).toBe('COMPLETED');
    expect(exp1.body.rowCount).toBe(2);

    // Merchant B CANNOT download Merchant A's export (404)
    await request(app.getHttpServer())
      .get(`/api/v1/reports/exports/${exp1.body.id}/download`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // Merchant A can download and CSV contains formula-sanitized orderNumber
    const dlA = await request(app.getHttpServer())
      .get(`/api/v1/reports/exports/${exp1.body.id}/download`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    const csvText = Buffer.from(dlA.body.inlineBase64 as string, 'base64').toString('utf8');
    expect(csvText).toContain("'=CMD|calc!A0");
    expect(order1.id).toBeTruthy();

    // XLSX and PDF exports succeed
    const expXlsx = await request(app.getHttpServer())
      .post('/api/v1/reports/exports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ reportType: 'ORDERS', format: 'XLSX', preset: 'last_30_days' })
      .expect(201);
    expect(expXlsx.body.status).toBe('COMPLETED');

    const expPdf = await request(app.getHttpServer())
      .post('/api/v1/reports/exports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ reportType: 'ORDERS', format: 'PDF', preset: 'last_30_days' })
      .expect(201);
    expect(expPdf.body.status).toBe('COMPLETED');

    // Verify Merchant B reports list is empty (0 exports)
    const jobsB = await request(app.getHttpServer())
      .get('/api/v1/reports/exports/jobs')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(jobsB.body).toHaveLength(0);
    expect(merchantBId).toBeTruthy();
  });
});
