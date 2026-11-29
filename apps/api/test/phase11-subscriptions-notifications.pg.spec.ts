import { INestApplication, ServiceUnavailableException, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { runWithTenantContext } from '../src/common/context/tenant-context';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { EmailService } from '../src/modules/notifications/email.service';
import { NotificationsModule } from '../src/modules/notifications/notifications.module';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { ShipmentsService } from '../src/modules/shipments/shipments.service';
import { StoresModule } from '../src/modules/stores/stores.module';
import { StoresService } from '../src/modules/stores/stores.service';
import { EntitlementService } from '../src/modules/subscriptions/entitlement.service';
import { SubscriptionsModule } from '../src/modules/subscriptions/subscriptions.module';
import { SubscriptionsService } from '../src/modules/subscriptions/subscriptions.service';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 11: Subscriptions & Notifications PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let notificationsService: NotificationsService;
  let subscriptionsService: SubscriptionsService;
  let entitlementService: EntitlementService;
  let storesService: StoresService;
  let emailService: EmailService;

  let adminToken: string;
  let merchantAToken: string;
  let merchantAId: string;
  let merchantAUserId: string;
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
        AuditModule,
        AuthModule,
        StoresModule,
        SubscriptionsModule,
        NotificationsModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    notificationsService = moduleRef.get(NotificationsService);
    subscriptionsService = moduleRef.get(SubscriptionsService);
    entitlementService = moduleRef.get(EntitlementService);
    storesService = moduleRef.get(StoresService);
    emailService = moduleRef.get(EmailService);

    await prisma.notificationDeliveryLog.deleteMany();
    await prisma.notificationPreference.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.subscriptionPayment.deleteMany();
    await prisma.subscriptionInvoice.deleteMany();
    await prisma.subscriptionHistory.deleteMany();
    await prisma.merchantSubscription.deleteMany();
    await prisma.subscriptionPlan.deleteMany();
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
        email: 'p11-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Sub Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;
    merchantAUserId = regA.body.user.id as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p11-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Sub Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p11-admin@shahnati.sa',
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
      .send({ email: 'p11-admin@shahnati.sa', password: 'AdminPass#2026' })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;
  }, 30000);

  afterAll(async () => {
    await prisma.notificationDeliveryLog.deleteMany();
    await prisma.notificationPreference.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.subscriptionPayment.deleteMany();
    await prisma.subscriptionInvoice.deleteMany();
    await prisma.subscriptionHistory.deleteMany();
    await prisma.merchantSubscription.deleteMany();
    await prisma.subscriptionPlan.deleteMany();
    await app.close();
  }, 15000);

  it('manages plans with snapshot versioning, enforces RBAC, prevents concurrent duplicate subscriptions, and enforces entitlements', async () => {
    // Merchant cannot create plan (403)
    await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        code: 'UNAUTH',
        nameAr: 'غير مصرح',
        nameEn: 'Unauthorized',
        price: '99.00',
        billingCycle: 'MONTHLY',
      })
      .expect(403);

    // Admin creates Starter plan (maxStores = 1, trialDays = 0, gracePeriodDays = 2)
    const starter = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'STARTER_P11',
        nameAr: 'الباقة الأساسية',
        nameEn: 'Starter Plan',
        price: '149.00',
        billingCycle: 'MONTHLY',
        trialDays: 0,
        gracePeriodDays: 2,
        maxStores: 1,
        maxMonthlyShipments: 5,
      })
      .expect(201);

    const pro = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'PRO_P11',
        nameAr: 'الباقة الاحترافية',
        nameEn: 'Pro Plan',
        price: '399.00',
        billingCycle: 'YEARLY',
        trialDays: 7,
        gracePeriodDays: 3,
        maxStores: 5,
      })
      .expect(201);

    // Concurrent startSubscription on Starter -> 1 succeeds (201), 1 fails (409)
    const [s1, s2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/subscriptions/start')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ planId: starter.body.id }),
      request(app.getHttpServer())
        .post('/api/v1/subscriptions/start')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ planId: starter.body.id }),
    ]);
    const startStatuses = [s1.status, s2.status].sort((a, b) => a - b);
    expect(startStatuses).toEqual([201, 409]);

    const subResp = s1.status === 201 ? s1.body : s2.body;
    expect(subResp.status).toBe('PAST_DUE'); // Not ACTIVE until paid!
    const invoiceId = subResp.invoices[0].id as string;

    // Updating Starter price to 999.00 does NOT mutate existing subscription's planSnapshot
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/subscriptions/plans/${starter.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: '999.00' })
      .expect(200);

    const curA = await request(app.getHttpServer())
      .get('/api/v1/subscriptions/current')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(curA.body.subscription.planSnapshot.price).toBe('149');

    // Merchant cannot record manual payment (403)
    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${invoiceId}/pay`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ paymentReference: 'FAKE-SELF-PAY' })
      .expect(403);

    // Admin records manual payment once (idempotent replay, 409 on different key)
    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${invoiceId}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'p11-pay-1')
      .send({ paymentReference: 'BANK-SUB-001' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${invoiceId}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'p11-pay-1')
      .send({ paymentReference: 'BANK-SUB-001' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${invoiceId}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'p11-pay-2')
      .send({ paymentReference: 'BANK-SUB-002' })
      .expect(409);

    // Entitlement enforcement: maxStores = 1 -> 1st store succeeds (201), 2nd store blocked (403)
    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ name: 'Store 1', platform: 'MANUAL' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ name: 'Store 2', platform: 'MANUAL' })
      .expect(403);

    // Reading stores is NEVER blocked
    await request(app.getHttpServer())
      .get('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);

    // Tenant isolation: Merchant B has no access to Merchant A's invoices
    const invB = await request(app.getHttpServer())
      .get('/api/v1/subscriptions/invoices')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(invB.body.items).toHaveLength(0);

    // Change plan & cancel
    const changed = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/change-plan')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ newPlanId: pro.body.id, effectiveImmediately: true })
      .expect(201);
    expect(changed.body.planId).toBe(pro.body.id);

    const canceled = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/cancel')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ immediate: true, reason: 'Testing immediate cancel' })
      .expect(201);
    expect(canceled.body.status).toBe('CANCELED');

    // Confirm Phase 10 Ledger/Wallet untouched by subscription billing
    const jeCount = await prisma.journalEntry.count();
    expect(jeCount).toBe(0);
  });

  it('handles trial, renewal idempotency, payment failure & grace period expiration', async () => {
    const plan = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'TRIAL_P11',
        nameAr: 'باقة تجريبية',
        nameEn: 'Trial Plan',
        price: '100.00',
        billingCycle: 'MONTHLY',
        trialDays: 14,
        gracePeriodDays: 1,
      })
      .expect(201);

    const sub = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/start')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .send({ planId: plan.body.id, useTrial: true })
      .expect(201);
    expect(sub.body.status).toBe('TRIALING');

    // Renew with idempotency key -> generates 1 OPEN invoice
    const ren1 = await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/${sub.body.id}/renew`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'p11-renew-1')
      .send({ merchantId: merchantBId })
      .expect(201);

    const ren2 = await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/${sub.body.id}/renew`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'p11-renew-1')
      .send({ merchantId: merchantBId })
      .expect(201);
    expect(ren2.body.invoice.id).toBe(ren1.body.invoice.id);

    // Record payment failure -> OVERDUE + PAST_DUE
    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${ren1.body.invoice.id}/fail`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Card declined' })
      .expect(201);

    // Backdate graceEndsAt and run expiration processor -> SUSPENDED
    await prisma.merchantSubscription.update({
      where: { id: sub.body.id },
      data: { graceEndsAt: new Date(Date.now() - 60_000) },
    });
    const exp = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/process-expirations')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(exp.body.suspendedCount).toBeGreaterThanOrEqual(1);
  });

  it('dispatches in-app & email notifications with tenant isolation, read tracking, Resend unconfigured/failure handling, and job idempotency', async () => {
    // 1. Resend unconfigured -> SKIPPED_UNCONFIGURED (never fakes SENT)
    const res1 = await notificationsService.dispatchNotification({
      merchantId: merchantAId,
      userId: merchantAUserId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      type: 'INVOICE_OPENED',
      titleAr: 'فاتورة جديدة',
      titleEn: 'New Invoice',
      bodyAr: 'تم إصدار فاتورة اشتراك جديدة',
      bodyEn: 'A new subscription invoice has been issued',
      idempotencyKey: 'notif-p11-1',
    });
    expect(res1.notification).toBeTruthy();
    expect(res1.deliveryLog?.status).toBe('SKIPPED_UNCONFIGURED');

    // 2. Tenant isolation & unread count
    const listA = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(listA.body.unreadCount).toBe(1);

    const listB = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(listB.body.items).toHaveLength(0);

    await request(app.getHttpServer())
      .post(`/api/v1/notifications/${res1.notification!.id}/read`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/v1/notifications/${res1.notification!.id}/read`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);

    const afterRead = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(afterRead.body.unreadCount).toBe(0);

    // 3. Resend failure records FAILED + attempts, and job re-delivery on SENT is idempotent
    const failSpy = jest
      .spyOn(emailService, 'sendEmail')
      .mockRejectedValueOnce(new Error('Resend 503 temporary outage'));
    await expect(
      notificationsService.dispatchNotification({
        merchantId: merchantAId,
        userId: merchantAUserId,
        recipientEmail: 'p11-merchant-a@shahnati.sa',
        type: 'PAYMENT_FAILED',
        titleAr: 'فشل السداد',
        titleEn: 'Payment Failed',
        bodyAr: 'تعذر تحصيل الفاتورة',
        bodyEn: 'Invoice payment failed',
        idempotencyKey: 'notif-p11-fail',
      }),
    ).rejects.toThrow('Resend 503 temporary outage');
    failSpy.mockRestore();

    const failedLog = await prisma.notificationDeliveryLog.findUniqueOrThrow({
      where: {
        merchantId_idempotencyKey: {
          merchantId: merchantAId,
          idempotencyKey: 'email:notif-p11-fail',
        },
      },
    });
    expect(failedLog.status).toBe('FAILED');
    expect(failedLog.attempts).toBe(1);

    // Now succeed on retry and prove re-delivery does NOT call sendEmail twice
    const okSpy = jest
      .spyOn(emailService, 'sendEmail')
      .mockResolvedValue({ status: 'SENT', providerMessageId: 're_msg_123' });

    await notificationsService.processEmailDeliveryJob(failedLog.id, merchantAId, {
      deliveryLogId: failedLog.id,
      merchantId: merchantAId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      titleAr: 'فشل السداد',
      titleEn: 'Payment Failed',
      bodyAr: 'تعذر تحصيل الفاتورة',
      bodyEn: 'Invoice payment failed',
    });
    await notificationsService.processEmailDeliveryJob(failedLog.id, merchantAId, {
      deliveryLogId: failedLog.id,
      merchantId: merchantAId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      titleAr: 'فشل السداد',
      titleEn: 'Payment Failed',
      bodyAr: 'تعذر تحصيل الفاتورة',
      bodyEn: 'Invoice payment failed',
    });
    expect(okSpy).toHaveBeenCalledTimes(1);
    okSpy.mockRestore();
  });

  it('verifies automatic lifecycle cycles (idempotent due renewals & scheduled cancel), fail-closed entitlements, shipment limits, concurrency safety, and worker queue dispatch', async () => {
    // 1. Automatic lifecycle: due renewal + idempotent re-run + scheduled cancelAtPeriodEnd
    const autoPlan = await request(app.getHttpServer())
      .post('/api/v1/admin/subscriptions/plans')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'AUTO_P11',
        nameAr: 'باقة تلقائية',
        nameEn: 'Auto Plan',
        price: '199.00',
        billingCycle: 'MONTHLY',
        trialDays: 0,
        gracePeriodDays: 2,
        maxStores: 2,
        maxMonthlyShipments: 1,
      })
      .expect(201);

    // Cancel any existing merchant A sub first, then start AUTO_P11
    const subA = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/start')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ planId: autoPlan.body.id })
      .expect(201);

    // Pay initial invoice so subA is ACTIVE
    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${subA.body.invoices[0].id}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentReference: 'BANK-AUTO-1' })
      .expect(201);

    // Backdate currentPeriodEnd to make subA due for automatic renewal
    const backdatedEnd = new Date(Date.now() - 60_000);
    await prisma.merchantSubscription.update({
      where: { id: subA.body.id },
      data: { currentPeriodEnd: backdatedEnd },
    });
    const subBeforeRenew = await prisma.merchantSubscription.findUniqueOrThrow({
      where: { id: subA.body.id },
    });

    const cycle1 = await subscriptionsService.runLifecycleCycle();
    expect(cycle1.renewals.renewedCount).toBe(1);

    // Renewal invoice issued -> status is PAST_DUE, NOT ACTIVE, and period is NOT extended before payment!
    const subAfterInvoice = await prisma.merchantSubscription.findUniqueOrThrow({
      where: { id: subA.body.id },
    });
    expect(subAfterInvoice.status).toBe('PAST_DUE');
    expect(subAfterInvoice.graceEndsAt).toBeTruthy();
    expect(subAfterInvoice.currentPeriodStart.getTime()).toBe(
      subBeforeRenew.currentPeriodStart.getTime(),
    );
    expect(subAfterInvoice.currentPeriodEnd.getTime()).toBe(
      subBeforeRenew.currentPeriodEnd.getTime(),
    );

    // Cannot issue another paid/unpaid renewal cycle while PAST_DUE / unpaid invoice exists
    await expect(
      subscriptionsService.renewSubscription(subA.body.id, merchantAId, null, 'different-key'),
    ).rejects.toMatchObject({ status: 409 });

    // Re-running lifecycle cycle is idempotent (0 duplicate renewals while PAST_DUE)
    const cycle2 = await subscriptionsService.runLifecycleCycle();
    expect(cycle2.renewals.renewedCount).toBe(0);

    const renewalInvoices = await prisma.subscriptionInvoice.findMany({
      where: { subscriptionId: subA.body.id },
      orderBy: { createdAt: 'desc' },
    });
    expect(renewalInvoices).toHaveLength(2); // initial + 1 renewal
    const latestInv = renewalInvoices[0]!;

    // Only after verified payment does subscription become ACTIVE and extend period
    await request(app.getHttpServer())
      .post(`/api/v1/admin/subscriptions/invoices/${latestInv.id}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentReference: 'BANK-RENEW-PAID-1' })
      .expect(201);

    const subAfterPay = await prisma.merchantSubscription.findUniqueOrThrow({
      where: { id: subA.body.id },
    });
    expect(subAfterPay.status).toBe('ACTIVE');
    expect(subAfterPay.graceEndsAt).toBeNull();
    expect(subAfterPay.currentPeriodStart.getTime()).toBe(latestInv.periodStart.getTime());
    expect(subAfterPay.currentPeriodEnd.getTime()).toBe(latestInv.periodEnd.getTime());

    // Scheduled cancelAtPeriodEnd -> EXPIRED when period ends
    await prisma.merchantSubscription.update({
      where: { id: subA.body.id },
      data: {
        status: 'ACTIVE',
        cancelAtPeriodEnd: true,
        currentPeriodEnd: new Date(Date.now() - 60_000),
      },
    });
    const cycle3 = await subscriptionsService.runLifecycleCycle();
    expect(cycle3.expirations.expiredCount).toBe(1);

    const cycle4 = await subscriptionsService.runLifecycleCycle();
    expect(cycle4.expirations.expiredCount).toBe(0);

    // Re-activate subA with maxStores = 2 (1 store already exists from previous test -> 1 slot left)
    await prisma.merchantSubscription.update({
      where: { id: subA.body.id },
      data: {
        status: 'ACTIVE',
        cancelAtPeriodEnd: false,
        currentPeriodStart: new Date(Date.now() - 3600_000),
        currentPeriodEnd: new Date(Date.now() + 30 * 86400_000),
      },
    });

    // 2. Concurrent store creation: 3 parallel requests for 1 remaining slot -> exactly 1 succeeds (201) and 2 rejected (403)
    const concurrentStores = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/stores')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ name: 'Concurrent Store 1', platform: 'MANUAL' }),
      request(app.getHttpServer())
        .post('/api/v1/stores')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ name: 'Concurrent Store 2', platform: 'MANUAL' }),
      request(app.getHttpServer())
        .post('/api/v1/stores')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ name: 'Concurrent Store 3', platform: 'MANUAL' }),
    ]);
    const storeStatuses = concurrentStores.map((r) => r.status).sort((a, b) => a - b);
    expect(storeStatuses).toEqual([201, 403, 403]);

    // 3. Shipment limit enforcement (maxMonthlyShipments = 1)
    await entitlementService.assertCanCreateShipment(merchantAId);
    const countSpy = jest.spyOn(prisma.shipment, 'count').mockResolvedValueOnce(1);
    await expect(entitlementService.assertCanCreateShipment(merchantAId)).rejects.toMatchObject({
      status: 403,
    });
    countSpy.mockRestore();

    // 4. Fail-Closed when EntitlementService is absent or fails
    const failClosedStores = new StoresService(
      prisma,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      undefined,
    );
    await expect(
      runWithTenantContext(
        { merchantId: merchantAId, userId: merchantAUserId, memberRoleCode: 'MERCHANT_OWNER', isOwner: true, permissions: [] },
        () => failClosedStores.createStore({ name: 'Bypass Attempt', platform: 'MANUAL' }, {}),
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    const failClosedShipments = new ShipmentsService(
      prisma,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      { get: () => undefined } as any,
      undefined,
    );
    await expect(
      runWithTenantContext(
        { merchantId: merchantAId, userId: merchantAUserId, memberRoleCode: 'MERCHANT_OWNER', isOwner: true, permissions: [] },
        () =>
          failClosedShipments.createShipment(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            {} as any,
            undefined,
            {},
          ),
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    // Read operations remain available even if entitlement check would fail
    const storesList = await runWithTenantContext(
      { merchantId: merchantAId, userId: merchantAUserId, memberRoleCode: 'MERCHANT_OWNER', isOwner: true, permissions: [] },
      () => storesService.listStores({ page: 1, limit: 10 }),
    );
    expect(storesList.total).toBe(2);

    // 5. Notification worker queue dispatch (does NOT send inline when queue active) & retry limit guard
    const addJobMock = jest.fn().mockResolvedValue({ id: 'job-1' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (notificationsService as any).notifQueue = { add: addJobMock };
    const sendSpy = jest.spyOn(emailService, 'sendEmail');

    const queuedRes = await notificationsService.dispatchNotification({
      merchantId: merchantAId,
      userId: merchantAUserId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      type: 'QUEUED_CHECK',
      titleAr: 'اختبار الطابور',
      titleEn: 'Queue Check',
      bodyAr: 'تمت الجدولة في الطابور',
      bodyEn: 'Enqueued to worker',
      idempotencyKey: 'notif-p11-queue-check',
    });
    expect(addJobMock).toHaveBeenCalledTimes(1);
    expect(sendSpy).not.toHaveBeenCalled();
    expect(queuedRes.deliveryLog?.status).toBe('PENDING');

    // Retry policy guard: after 3 failed attempts, further invocations do not call sendEmail
    await prisma.notificationDeliveryLog.update({
      where: { id: queuedRes.deliveryLog!.id },
      data: { status: 'FAILED', attempts: 3 },
    });
    await notificationsService.processEmailDeliveryJob(queuedRes.deliveryLog!.id, merchantAId, {
      deliveryLogId: queuedRes.deliveryLog!.id,
      merchantId: merchantAId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      titleAr: 'اختبار الطابور',
      titleEn: 'Queue Check',
      bodyAr: 'تمت الجدولة في الطابور',
      bodyEn: 'Enqueued to worker',
    });
    expect(sendSpy).not.toHaveBeenCalled();
    sendSpy.mockRestore();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (notificationsService as any).notifQueue = null;

    // 6. Crash window: Worker sends via Resend successfully, crashes BEFORE DB SENT commit, then restarts & re-delivers with same Idempotency-Key
    const crashLog = await prisma.notificationDeliveryLog.create({
      data: {
        merchantId: merchantAId,
        userId: merchantAUserId,
        channel: 'EMAIL',
        recipientEmail: 'p11-merchant-a@shahnati.sa',
        notificationType: 'CRASH_WINDOW_TEST',
        status: 'PENDING',
        idempotencyKey: 'email:notif-p11-crash-window',
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const origApiKey = (emailService as any).apiKey;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (emailService as any).apiKey = 're_test_key_crash_window';
    const origFetch = global.fetch;
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 're_crash_msg_1' }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const origUpdate = prisma.notificationDeliveryLog.update.bind(prisma.notificationDeliveryLog);
    const updateSpy = jest
      .spyOn(prisma.notificationDeliveryLog, 'update')
      // 1st update increments attempts -> allow; 2nd update sets SENT -> simulate crash!
      .mockImplementationOnce(origUpdate)
      .mockRejectedValueOnce(new Error('Simulated worker crash before DB SENT commit'));

    await expect(
      notificationsService.processEmailDeliveryJob(crashLog.id, merchantAId, {
        deliveryLogId: crashLog.id,
        merchantId: merchantAId,
        recipientEmail: 'p11-merchant-a@shahnati.sa',
        titleAr: 'اختبار التعطل',
        titleEn: 'Crash Window Test',
        bodyAr: 'اختبار',
        bodyEn: 'Test',
      }),
    ).rejects.toThrow('Simulated worker crash before DB SENT commit');
    updateSpy.mockRestore();

    // Verify Resend was called with deterministic Idempotency-Key header
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers['Idempotency-Key']).toBe(
      'email:notif-p11-crash-window',
    );

    // Worker restarts & re-delivers job -> sends EXACT same Idempotency-Key to Resend and commits SENT
    await notificationsService.processEmailDeliveryJob(crashLog.id, merchantAId, {
      deliveryLogId: crashLog.id,
      merchantId: merchantAId,
      recipientEmail: 'p11-merchant-a@shahnati.sa',
      titleAr: 'اختبار التعطل',
      titleEn: 'Crash Window Test',
      bodyAr: 'اختبار',
      bodyEn: 'Test',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1].headers['Idempotency-Key']).toBe(
      'email:notif-p11-crash-window',
    );
    const persistedCrashLog = await prisma.notificationDeliveryLog.findUniqueOrThrow({
      where: { id: crashLog.id },
    });
    expect(persistedCrashLog.status).toBe('SENT');
    expect(persistedCrashLog.providerMessageId).toBe('re_crash_msg_1');

    global.fetch = origFetch;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (emailService as any).apiKey = origApiKey;
  });
});
