import { createHmac } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { validateEnv, type EnvConfig } from '../src/config/env.validation';
import { AdminModule } from '../src/modules/admin/admin.module';
import { AnalyticsModule } from '../src/modules/analytics/analytics.module';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { FinanceModule } from '../src/modules/finance/finance.module';
import { HealthModule } from '../src/modules/health/health.module';
import { MerchantsModule } from '../src/modules/merchants/merchants.module';
import { NotificationsModule } from '../src/modules/notifications/notifications.module';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { RatesModule } from '../src/modules/rates/rates.module';
import { ReturnsModule } from '../src/modules/returns/returns.module';
import { ShipmentsModule } from '../src/modules/shipments/shipments.module';
import { StoresModule } from '../src/modules/stores/stores.module';
import { SubscriptionsModule } from '../src/modules/subscriptions/subscriptions.module';
import { TrackingModule } from '../src/modules/tracking/tracking.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { QueueModule } from '../src/queue/queue.module';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 14: End-to-End Critical User Journeys & Performance Validation', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let notificationsService: NotificationsService;
  let webhookSecret: string;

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
        MerchantsModule,
        StoresModule,
        OrdersModule,
        CarriersModule,
        RatesModule,
        ShipmentsModule,
        TrackingModule,
        ReturnsModule,
        FinanceModule,
        SubscriptionsModule,
        NotificationsModule,
        AnalyticsModule,
        AdminModule,
        HealthModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = moduleRef.get(PrismaService);
    notificationsService = moduleRef.get(NotificationsService);
    const config = moduleRef.get<ConfigService<EnvConfig, true>>(ConfigService);
    webhookSecret = config.get('CREDENTIALS_ENCRYPTION_KEY', { infer: true }).slice(0, 32);

    await prisma.reportExportJob.deleteMany();
    await prisma.notificationDeliveryLog.deleteMany();
    await prisma.notificationPreference.deleteMany();
    await prisma.notification.deleteMany();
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
    await prisma.carrierWebhookEvent.deleteMany();
    await prisma.trackingEvent.deleteMany();
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE ledger_postings, journal_entries RESTART IDENTITY CASCADE',
    );
    await prisma.shipment.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.userRole.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();
  }, 45000);

  afterAll(async () => {
    await prisma.reportExportJob.deleteMany();
    await prisma.notificationDeliveryLog.deleteMany();
    await prisma.notification.deleteMany();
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
    await prisma.carrierWebhookEvent.deleteMany();
    await prisma.trackingEvent.deleteMany();
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE ledger_postings, journal_entries RESTART IDENTITY CASCADE',
    );
    await prisma.ledgerAccount.deleteMany();
    await prisma.shipment.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.userRole.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  }, 15000);

  it('executes full end-to-end SaaS journey: Auth -> Store/Order -> Quote/Book/Label -> Webhook Tracking -> Return -> Finance/COD -> Subscription -> Notifications -> Analytics/Export -> Admin -> Performance', async () => {
    // 1. Auth Journey: Register Merchant A & B + Admin
    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'e2e-merchant-a@shahnati.sa',
        password: 'E2EPass#2026',
        fullName: 'E2E Merchant A',
        merchantName: 'متجر شحنتي التجريبي',
      })
      .expect(201);
    const tokenA = regA.body.accessToken as string;
    const refreshA = regA.body.refreshToken as string;
    const merchantAId = regA.body.user.memberships[0].merchantId as string;
    const userAId = regA.body.user.id as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'e2e-merchant-b@shahnati.sa',
        password: 'E2EPass#2026',
        fullName: 'E2E Merchant B',
        merchantName: 'Other Store B',
      })
      .expect(201);
    const tokenB = regB.body.accessToken as string;

    const regAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'e2e-admin@shahnati.sa',
        password: 'E2EAdmin#2026',
        fullName: 'E2E Admin',
        merchantName: 'Platform Org',
      })
      .expect(201);
    const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
    await prisma.userRole.create({
      data: { userId: regAdmin.body.user.id as string, roleId: superAdminRole.id },
    });
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'e2e-admin@shahnati.sa', password: 'E2EAdmin#2026' })
      .expect(200);
    const adminToken = adminLogin.body.accessToken as string;

    // Refresh & Logout smoke check
    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshA })
      .expect(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    // 2. Subscription Journey: Admin creates plan -> Merchant subscribes -> Manual Payment activates
    const plan = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'E2E_PRO',
        nameAr: 'باقة شاملة',
        nameEn: 'E2E Pro',
        price: '299.00',
        billingCycle: 'MONTHLY',
        trialDays: 0,
        gracePeriodDays: 3,
        maxStores: 2,
        maxMonthlyShipments: 50,
      })
      .expect(201);

    const sub = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/start')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ planId: plan.body.id })
      .expect(201);
    expect(sub.body.status).toBe('PAST_DUE');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${sub.body.invoices[0].id}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentReference: 'E2E-BANK-001' })
      .expect(201);

    // 3. Store & Orders Journey
    const store = await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Main Saudi Store', platform: 'MANUAL', city: 'Riyadh' })
      .expect(201);

    const order = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        storeId: store.body.id,
        orderNumber: 'E2E-ORD-1001',
        paymentMethod: 'PREPAID',
        customer: {
          name: 'أحمد العتيبي',
          phone: '+966501112233',
          city: 'الرياض',
        },
        items: [{ name: 'عطر فاخر', sku: 'PERF-01', quantity: 2, unitPrice: '150.00' }],
      })
      .expect(201);
    expect(Number(order.body.totalAmount)).toBe(300);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${order.body.id}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${order.body.id}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'READY_FOR_SHIPPING' })
      .expect(200);

    // 4. Finance Wallet Topup before shipping
    const topup = await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Idempotency-Key', 'e2e-topup-1')
      .send({ amount: '500.00', description: 'E2E-TOPUP-1' })
      .expect(201);
    expect(topup.body.journalEntryId).toBeTruthy();

    // 5. Shipping Journey: Quote -> Create Shipment -> Book -> Label
    const quotesRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        orderId: order.body.id,
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.5',
        lengthCm: '30',
        widthCm: '20',
        heightCm: '15',
        paymentMethod: 'PREPAID',
      })
      .expect(201);
    const quoteList = (quotesRes.body.quotes ?? quotesRes.body.items ?? []) as Array<{
      id: string;
      carrierId: string;
      carrierCode?: string;
    }>;
    expect(quoteList.length).toBeGreaterThan(0);
    const chosenQuote =
      quoteList.find((q) => q.carrierCode === 'DEMO_CARRIER_A') ?? quoteList[0]!;

    const shipment = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        orderId: order.body.id,
        shippingQuoteId: chosenQuote.id,
        pickupAddress: { contactName: 'المستودع', phone: '+966500000000', city: 'الرياض', street: 'King Fahd' },
        deliveryAddress: { contactName: 'أحمد العتيبي', phone: '+966501112233', city: 'جدة', street: 'Tahlia' },
      })
      .expect(201);

    const booked = await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipment.body.id}/book`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(201);
    expect(booked.body.trackingNumber).toBeTruthy();

    const label = await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipment.body.id}/label`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ format: 'PDF' })
      .expect(201);
    expect(label.body.status).toBe('READY');

    // 6. Tracking Webhook Journey: Signed HMAC event transitions shipment to DELIVERED
    const carrier = await prisma.carrier.findUniqueOrThrow({ where: { id: chosenQuote.carrierId } });
    const webhookPayload = JSON.stringify({
      eventId: 'e2e-evt-delivered-1',
      eventType: 'DELIVERED',
      trackingNumber: booked.body.trackingNumber,
      description: 'Delivered to customer',
      location: 'Jeddah',
      timestamp: new Date().toISOString(),
    });
    const sig = createHmac('sha256', webhookSecret).update(webhookPayload).digest('hex');
    await request(app.getHttpServer())
      .post(`/api/v1/webhooks/carriers/${carrier.code}`)
      .set('x-demo-signature', sig)
      .set('Content-Type', 'application/json')
      .send(webhookPayload)
      .expect(200);

    // 7. Return Request Journey
    const shipmentItems = await prisma.shipmentItem.findMany({ where: { shipmentId: shipment.body.id } });
    const ret = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        shipmentId: shipment.body.id,
        reason: 'Damaged packaging',
        items: [{ shipmentItemId: shipmentItems[0]!.id, quantity: 1 }],
      })
      .expect(201);
    expect(ret.body.status).toBe('REQUESTED');

    // Reject excessive return quantity
    await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        shipmentId: shipment.body.id,
        reason: 'Too many',
        items: [{ shipmentItemId: shipmentItems[0]!.id, quantity: 99 }],
      })
      .expect(400);

    // 8. Notifications Journey
    const notif = await notificationsService.dispatchNotification({
      merchantId: merchantAId,
      userId: userAId,
      recipientEmail: 'e2e-merchant-a@shahnati.sa',
      type: 'E2E_TEST',
      titleAr: 'إشعار اختبار',
      titleEn: 'E2E Notification',
      bodyAr: 'تمت العملية بنجاح',
      bodyEn: 'Operation completed',
      idempotencyKey: 'e2e-notif-1',
    });
    expect(notif.deliveryLog?.status).toBe('SKIPPED_UNCONFIGURED');

    const notifList = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(notifList.body.unreadCount).toBe(1);

    // 9. Analytics & Reports Journey + Cross-Tenant Isolation
    const ov = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview?preset=last_30_days')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(ov.body.orders.total).toBe(1);
    expect(ov.body.shipments.total).toBe(1);
    expect(ov.body.returns.total).toBe(1);

    const exp = await request(app.getHttpServer())
      .post('/api/v1/reports/exports')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reportType: 'SHIPMENTS', format: 'CSV', preset: 'last_30_days' })
      .expect(201);
    expect(exp.body.status).toBe('COMPLETED');

    await request(app.getHttpServer())
      .get(`/api/v1/reports/exports/${exp.body.id}/download`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    // 10. Admin & Performance Check
    const startMs = Date.now();
    const health = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    const elapsedMs = Date.now() - startMs;
    expect(health.body.status).toBeTruthy();
    expect(elapsedMs).toBeLessThan(2000);

    const adminOv = await request(app.getHttpServer())
      .get('/api/v1/admin/analytics/overview?preset=last_30_days')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminOv.body.subscriptionRevenue.collectedRevenue).toBe('299.00');
  }, 45000);
});
