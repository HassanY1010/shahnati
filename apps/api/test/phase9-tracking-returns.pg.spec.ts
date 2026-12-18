import { createHmac } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { validateEnv, type EnvConfig } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { RatesModule } from '../src/modules/rates/rates.module';
import { ReturnsModule } from '../src/modules/returns/returns.module';
import { ReturnsService } from '../src/modules/returns/returns.service';
import { ShipmentsModule } from '../src/modules/shipments/shipments.module';
import { TrackingModule } from '../src/modules/tracking/tracking.module';
import { TrackingService } from '../src/modules/tracking/tracking.service';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 9: Tracking & Returns PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let trackingService: TrackingService;
  let returnsService: ReturnsService;
  let webhookSecret: string;

  let merchantAToken: string;
  let merchantAId: string;
  let merchantAUserId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let viewerToken: string;
  let storeAId: string;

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
        AuditModule,
        AuthModule,
        OrdersModule,
        CarriersModule,
        RatesModule,
        ShipmentsModule,
        TrackingModule,
        ReturnsModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    trackingService = moduleRef.get(TrackingService);
    returnsService = moduleRef.get(ReturnsService);
    const configService = moduleRef.get(ConfigService<EnvConfig, true>);
    webhookSecret = configService.get('CREDENTIALS_ENCRYPTION_KEY', { infer: true }).slice(0, 32);

    await prisma.returnStatusHistory.deleteMany();
    await prisma.returnLabel.deleteMany();
    await prisma.returnItem.deleteMany();
    await prisma.returnRequest.deleteMany();
    await prisma.trackingSyncJob.deleteMany();
    await prisma.trackingEvent.deleteMany();
    await prisma.carrierWebhookEvent.deleteMany();
    await prisma.shipmentStatusHistory.deleteMany();
    await prisma.shipmentOperation.deleteMany();
    await prisma.shipmentLabel.deleteMany();
    await prisma.shipmentItem.deleteMany();
    await prisma.shipment.deleteMany();
    await prisma.shippingQuoteItem.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await prisma.carrierSyncLog.deleteMany();
    await prisma.carrierAccount.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.userRole.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();

    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p9-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Phase9 Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;
    merchantAUserId = regA.body.user.id as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p9-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Phase9 Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regViewer = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p9-viewer@shahnati.sa',
        password: 'ViewerPass#2026',
        fullName: 'Viewer User',
        merchantName: 'Viewer Temp',
      })
      .expect(201);
    const viewerUserId = regViewer.body.user.id as string;

    const viewerRole = await prisma.role.upsert({
      where: { code: 'TEST_P9_VIEWER' },
      update: {},
      create: {
        code: 'TEST_P9_VIEWER',
        nameAr: 'مشاهد فقط',
        nameEn: 'Read Only Viewer',
        scope: 'TENANT',
      },
    });
    const readPerms = await prisma.permission.findMany({
      where: { code: { in: ['tracking:read', 'returns:read'] } },
    });
    for (const p of readPerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: viewerRole.id, permissionId: p.id } },
        update: {},
        create: { roleId: viewerRole.id, permissionId: p.id },
      });
    }
    await prisma.merchantMember.deleteMany({ where: { userId: viewerUserId } });
    await prisma.userRole.deleteMany({ where: { userId: viewerUserId } });
    await prisma.merchantMember.create({
      data: { merchantId: merchantAId, userId: viewerUserId, roleId: viewerRole.id, isOwner: false },
    });
    await prisma.userRole.create({
      data: { userId: viewerUserId, roleId: viewerRole.id },
    });

    const viewerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'p9-viewer@shahnati.sa', password: 'ViewerPass#2026' })
      .expect(200);
    viewerToken = viewerLogin.body.accessToken as string;

    storeAId = (
      await prisma.store.create({
        data: { merchantId: merchantAId, name: 'Store A', platform: 'MANUAL', status: 'ACTIVE' },
      })
    ).id;
    await prisma.store.create({
      data: { merchantId: merchantBId, name: 'Store B', platform: 'MANUAL', status: 'ACTIVE' },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  function signWebhook(bodyObj: Record<string, unknown>): { raw: string; sig: string } {
    const raw = JSON.stringify(bodyObj);
    const sig = createHmac('sha256', webhookSecret).update(raw).digest('hex');
    return { raw, sig };
  }

  async function createAndBookShipment(
    token: string,
    mId: string,
    sId: string,
    suffix: string,
    carrierCode = 'DEMO_CARRIER_A',
    qty = 3,
  ) {
    const order = await prisma.order.create({
      data: {
        merchantId: mId,
        storeId: sId,
        orderNumber: `ORD-P9-${suffix}`,
        paymentMethod: 'PREPAID',
        subtotal: 100 * qty,
        shippingAmount: 25,
        totalAmount: 100 * qty + 25,
        currency: 'SAR',
        items: {
          create: [
            {
              sku: `SKU-P9-${suffix}`,
              name: 'منتج المرحلة التاسعة',
              quantity: qty,
              unitPrice: 100,
              totalAmount: 100 * qty,
            },
          ],
        },
      },
    });

    const quoteRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId: order.id,
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.0',
        lengthCm: '25',
        widthCm: '20',
        heightCm: '15',
        paymentMethod: 'PREPAID',
      })
      .expect(201);

    const quote = (quoteRes.body.quotes as Array<{ id: string; carrierCode: string }>).find(
      (q) => q.carrierCode === carrierCode,
    )!;

    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    const booked = await request(app.getHttpServer())
      .post(`/api/v1/shipments/${created.body.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    return {
      shipmentId: booked.body.id as string,
      trackingNumber: booked.body.trackingNumber as string,
      orderId: order.id,
      shipmentItemId: created.body.items[0].id as string,
    };
  }

  describe('Tracking', () => {
    it('ingests valid webhook event, rejects bad/missing signature, deduplicates replays, ignores untrusted merchantId, and isolates timeline', async () => {
      const { shipmentId, trackingNumber } = await createAndBookShipment(
        merchantAToken,
        merchantAId,
        storeAId,
        'TRK-1',
      );

      // Missing / bad signature rejected (401)
      await request(app.getHttpServer())
        .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ eventId: 'evt-bad-1', eventType: 'PICKED_UP', trackingNumber }))
        .expect(401);

      // Valid signed webhook with spoofed merchantId/tenantId -> resolves Merchant A from DB only!
      const payload = {
        eventId: 'evt-p9-picked-1',
        eventType: 'PICKED_UP',
        trackingNumber,
        merchantId: merchantBId, // spoofed!
        tenantId: merchantBId, // spoofed!
        location: 'الرياض',
        timestamp: new Date().toISOString(),
      };
      const { raw, sig } = signWebhook(payload);

      const wh1 = await request(app.getHttpServer())
        .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
        .set('Content-Type', 'application/json')
        .set('x-demo-signature', sig)
        .send(raw)
        .expect(200);

      expect(wh1.body.duplicate).toBe(false);
      expect(wh1.body.trackingMatched).toBe(true);
      expect(wh1.body.statusTransitioned).toBe(true);

      // Replay same webhook -> duplicate=true, no duplicate TrackingEvent
      const wh2 = await request(app.getHttpServer())
        .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
        .set('Content-Type', 'application/json')
        .set('x-demo-signature', sig)
        .send(raw)
        .expect(200);
      expect(wh2.body.duplicate).toBe(true);

      // Merchant A sees timeline; Merchant B gets 404
      const tlA = await request(app.getHttpServer())
        .get(`/api/v1/tracking/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(200);
      expect(tlA.body.shipmentStatus).toBe('PICKED_UP');
      expect(tlA.body.events).toHaveLength(1);

      await request(app.getHttpServer())
        .get(`/api/v1/tracking/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${merchantBToken}`)
        .expect(404);

      // Unmatched trackingNumber -> IGNORED, does not touch any shipment
      const unmatched = {
        eventId: 'evt-p9-unmatched',
        eventType: 'DELIVERED',
        trackingNumber: 'NON-EXISTENT-TRK',
      };
      const { raw: rawU, sig: sigU } = signWebhook(unmatched);
      const whU = await request(app.getHttpServer())
        .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
        .set('Content-Type', 'application/json')
        .set('x-demo-signature', sigU)
        .send(rawU)
        .expect(200);
      expect(whU.body.trackingMatched).toBe(false);
      expect(whU.body.status).toBe('RECEIVED');
    });

    it('handles late/unknown events without corrupting CANCELLED or progressed shipment status', async () => {
      const { shipmentId, trackingNumber } = await createAndBookShipment(
        merchantAToken,
        merchantAId,
        storeAId,
        'TRK-LATE',
      );

      // Cancel shipment first
      await request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ reason: 'Cancelled before delivery' })
        .expect(201);

      // Late DELIVERED webhook arrives -> must NOT resurrect CANCELLED shipment!
      const latePayload = {
        eventId: 'evt-p9-late-delivered',
        eventType: 'DELIVERED',
        trackingNumber,
        timestamp: new Date(Date.now() + 60_000).toISOString(),
      };
      const { raw, sig } = signWebhook(latePayload);
      const wh = await request(app.getHttpServer())
        .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
        .set('Content-Type', 'application/json')
        .set('x-demo-signature', sig)
        .send(raw)
        .expect(200);
      expect(wh.body.statusTransitioned).toBe(false);

      const ship = await request(app.getHttpServer())
        .get(`/api/v1/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(200);
      expect(ship.body.shipmentStatus).toBe('CANCELLED');
    });

    it('syncs demo tracking idempotently and fails closed (503) in production when BullMQ is missing', async () => {
      const { shipmentId } = await createAndBookShipment(
        merchantAToken,
        merchantAId,
        storeAId,
        'TRK-SYNC',
      );

      // Prod fail-closed
      const svc = trackingService as unknown as { isProd: boolean };
      const origProd = svc.isProd;
      svc.isProd = true;
      try {
        await request(app.getHttpServer())
          .post(`/api/v1/tracking/shipments/${shipmentId}/sync`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({})
          .expect(503);
      } finally {
        svc.isProd = origProd;
      }

      // Non-prod sync with Idempotency-Key + job re-delivery idempotency
      const sync1 = await request(app.getHttpServer())
        .post(`/api/v1/tracking/shipments/${shipmentId}/sync`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .set('Idempotency-Key', 'sync-p9-key-1')
        .send({})
        .expect(201);
      expect(sync1.body.status).toBe('COMPLETED');
      expect(sync1.body.eventsIngested).toBe(2);

      // Re-delivering completed sync job does not duplicate events
      await trackingService.processTrackingSyncJob(
        sync1.body.id as string,
        shipmentId,
        merchantAId,
        merchantAUserId,
      );
      const tl = await request(app.getHttpServer())
        .get(`/api/v1/tracking/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(200);
      expect(tl.body.events).toHaveLength(2);
    });
  });

  describe('Returns', () => {
    it('creates return, prevents cross-tenant creation, prevents over-returning & concurrent over-returning, and enforces state transitions', async () => {
      const { shipmentId, shipmentItemId } = await createAndBookShipment(
        merchantAToken,
        merchantAId,
        storeAId,
        'RET-1',
        'DEMO_CARRIER_A',
        3,
      );

      // Cross-tenant creation rejected (404)
      await request(app.getHttpServer())
        .post('/api/v1/returns')
        .set('Authorization', `Bearer ${merchantBToken}`)
        .send({
          shipmentId,
          reason: 'Cross-tenant attempt',
          items: [{ shipmentItemId, quantity: 1 }],
        })
        .expect(404);

      // Over-returning (> 3) rejected (400)
      await request(app.getHttpServer())
        .post('/api/v1/returns')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({
          shipmentId,
          reason: 'Too many items',
          items: [{ shipmentItemId, quantity: 4 }],
        })
        .expect(400);

      // Concurrent requests of qty=2 each on total qty=3 -> only 1 succeeds, other fails (400)
      const [c1, c2] = await Promise.all([
        request(app.getHttpServer())
          .post('/api/v1/returns')
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({
            shipmentId,
            reason: 'Concurrent return 1',
            items: [{ shipmentItemId, quantity: 2 }],
          }),
        request(app.getHttpServer())
          .post('/api/v1/returns')
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({
            shipmentId,
            reason: 'Concurrent return 2',
            items: [{ shipmentItemId, quantity: 2 }],
          }),
      ]);
      const statuses = [c1.status, c2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 400]);

      const returnId = (c1.status === 201 ? c1.body.id : c2.body.id) as string;

      // Cannot complete before receive+inspect (400)
      await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/complete`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(400);

      // RBAC: viewer cannot approve (403)
      await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/approve`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);

      // Full lifecycle: REQUESTED -> APPROVED -> LABEL_READY -> RECEIVED -> INSPECTED -> COMPLETED
      await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/approve`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);

      const lblRes = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/label`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ format: 'PDF' })
        .expect(201);
      expect(lblRes.body.status).toBe('READY');

      // Cross-tenant label download rejected (404)
      await request(app.getHttpServer())
        .get(`/api/v1/returns/${returnId}/label`)
        .set('Authorization', `Bearer ${merchantBToken}`)
        .expect(404);

      // Merchant A downloads valid %PDF-
      const pdfRes = await request(app.getHttpServer())
        .get(`/api/v1/returns/${returnId}/label/file`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .buffer(true)
        .parse((res, cb) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => cb(null, Buffer.concat(chunks)));
        })
        .expect(200);
      expect((pdfRes.body as Buffer).subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/receive`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/inspect`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ inspectionNotes: 'Item intact' })
        .expect(201);

      const completed = await request(app.getHttpServer())
        .post(`/api/v1/returns/${returnId}/complete`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);
      expect(completed.body.status).toBe('COMPLETED');
    });

    it('fails closed in production when Queue/Storage is missing for return labels, and ensures no Ledger/COD/Wallet mutations exist', async () => {
      const { shipmentId, shipmentItemId } = await createAndBookShipment(
        merchantAToken,
        merchantAId,
        storeAId,
        'RET-PROD',
      );

      const ret = await request(app.getHttpServer())
        .post('/api/v1/returns')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({
          shipmentId,
          reason: 'Prod fail closed test',
          items: [{ shipmentItemId, quantity: 1 }],
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/returns/${ret.body.id}/approve`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);

      const svc = returnsService as unknown as { isProd: boolean };
      const origProd = svc.isProd;
      svc.isProd = true;
      try {
        await request(app.getHttpServer())
          .post(`/api/v1/returns/${ret.body.id}/label`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({ format: 'PDF' })
          .expect(503);

        const after = await request(app.getHttpServer())
          .get(`/api/v1/returns/${ret.body.id}`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(200);
        expect(after.body.status).toBe('APPROVED');
      } finally {
        svc.isProd = origProd;
      }

      // Confirm Phase 9 return operations produced zero financial ledger/wallet/refund/settlement mutations
      const [refundCount, journalCount, walletTxCount] = await Promise.all([
        prisma.returnRefund.count(),
        prisma.journalEntry.count(),
        prisma.walletTransaction.count(),
      ]);
      expect(refundCount).toBe(0);
      expect(journalCount).toBe(0);
      expect(walletTxCount).toBe(0);
    });
  });
});
