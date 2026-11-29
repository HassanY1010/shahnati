import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { INestApplication, ServiceUnavailableException, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { LabelFormat } from '@prisma/client';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarrierAdapterRegistry } from '../src/modules/carriers/adapters/carrier-adapter.registry';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { RatesModule } from '../src/modules/rates/rates.module';
import { ShipmentLabelService } from '../src/modules/shipments/shipment-label.service';
import { ShipmentsModule } from '../src/modules/shipments/shipments.module';
import { ShipmentsService } from '../src/modules/shipments/shipments.service';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';
import { SupabaseStorageService } from '../src/storage/supabase-storage.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 8: Final Production Verification (BullMQ & Private Label Access)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let shipmentsService: ShipmentsService;
  let labelService: ShipmentLabelService;
  let storageService: SupabaseStorageService;
  let adapterRegistry: CarrierAdapterRegistry;

  let merchantAToken: string;
  let merchantAId: string;
  let merchantAUserId: string;
  let merchantBToken: string;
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
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    shipmentsService = moduleRef.get(ShipmentsService);
    labelService = moduleRef.get(ShipmentLabelService);
    storageService = moduleRef.get(SupabaseStorageService);
    adapterRegistry = moduleRef.get(CarrierAdapterRegistry);

    await prisma.returnStatusHistory.deleteMany();
    await prisma.returnLabel.deleteMany();
    await prisma.returnItem.deleteMany();
    await prisma.returnRequest.deleteMany();
    await prisma.trackingSyncJob.deleteMany();
    await prisma.trackingEvent.deleteMany();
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
        email: 'p8-prod-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Prod Merchant A',
        merchantName: 'Prod Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;
    merchantAUserId = regA.body.user.id as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p8-prod-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Prod Merchant B',
        merchantName: 'Prod Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;

    const storeA = await prisma.store.create({
      data: {
        merchantId: merchantAId,
        name: 'Prod Store A',
        platform: 'MANUAL',
        status: 'ACTIVE',
      },
    });
    storeAId = storeA.id;

    const demoCarrierA = await prisma.carrier.findFirstOrThrow({
      where: { code: 'DEMO_CARRIER_A', status: 'ACTIVE' },
    });
    await prisma.carrierAccount.create({
      data: {
        merchantId: merchantAId,
        carrierId: demoCarrierA.id,
        accountLabel: 'Prod Demo Account A',
        externalAccountId: 'PROD-DEMO-A',
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  async function createDraftShipment(suffix: string): Promise<{
    shipmentId: string;
    carrierId: string;
  }> {
    const order = await prisma.order.create({
      data: {
        merchantId: merchantAId,
        storeId: storeAId,
        orderNumber: `ORD-PROD-${suffix}`,
        paymentMethod: 'PREPAID',
        subtotal: 200,
        shippingAmount: 25,
        totalAmount: 225,
        currency: 'SAR',
        items: {
          create: [
            {
              sku: `SKU-PROD-${suffix}`,
              name: 'منتج تحقق إنتاجي',
              quantity: 1,
              unitPrice: 200,
              totalAmount: 200,
            },
          ],
        },
      },
    });

    const quoteRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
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

    const quote = (quoteRes.body.quotes as Array<{ id: string; carrierId: string; carrierCode: string }>)
      .find((q) => q.carrierCode === 'DEMO_CARRIER_A')!;

    const shipmentRes = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    return { shipmentId: shipmentRes.body.id as string, carrierId: quote.carrierId };
  }

  describe('1. BullMQ Production Execution', () => {
    it('fails closed with 503 BEFORE leaving misleading pending states when Redis/BullMQ is missing in production', async () => {
      const { shipmentId } = await createDraftShipment('FAIL-CLOSED');
      const svc = shipmentsService as unknown as { isProd: boolean };
      const origIsProd = svc.isProd;
      svc.isProd = true;

      try {
        // Booking without Redis in prod -> 503, status stays DRAFT, no CARRIER_BOOKING_REQUESTED
        await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/book`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(503);

        const afterBookFail = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId } });
        expect(afterBookFail.shipmentStatus).toBe('DRAFT');
        const bookOps = await prisma.shipmentOperation.findMany({
          where: { shipmentId, operationType: 'CARRIER_BOOKING_REQUESTED' },
        });
        expect(bookOps).toHaveLength(0);
      } finally {
        svc.isProd = origIsProd;
      }

      // Book in non-prod to test Label & Cancel fail-closed in prod
      await request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/book`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);

      svc.isProd = true;
      try {
        // Label without Redis in prod -> 503, status stays BOOKED, no LABEL_REQUESTED
        await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/label`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({ format: 'PDF' })
          .expect(503);

        const afterLabelFail = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId } });
        expect(afterLabelFail.shipmentStatus).toBe('BOOKED');
        const labelOps = await prisma.shipmentOperation.findMany({
          where: { shipmentId, operationType: 'LABEL_REQUESTED' },
        });
        expect(labelOps).toHaveLength(0);

        // Cancel without Redis in prod -> 503, status stays BOOKED, no CANCEL_REQUESTED
        await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/cancel`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({ reason: 'Prod no redis' })
          .expect(503);

        const afterCancelFail = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId } });
        expect(afterCancelFail.shipmentStatus).toBe('BOOKED');
        const cancelOps = await prisma.shipmentOperation.findMany({
          where: { shipmentId, operationType: 'CANCEL_REQUESTED' },
        });
        expect(cancelOps).toHaveLength(0);
      } finally {
        svc.isProd = origIsProd;
      }
    });

    it('routes Booking, Label, and Cancellation through BullMQ queues in production, handles job re-delivery idempotently, and persists queryable state', async () => {
      const { shipmentId, carrierId } = await createDraftShipment('BULLMQ-EXEC');
      const carrier = await prisma.carrier.findUniqueOrThrow({ where: { id: carrierId } });
      const adapter = adapterRegistry.resolve(carrier.adapterKey);

      const enqueuedJobs: Array<{ queue: string; name: string; data: unknown; opts: unknown }> = [];
      const svc = shipmentsService as unknown as {
        isProd: boolean;
        bookingQueue: { add: (name: string, data: unknown, opts: unknown) => Promise<void> } | null;
        labelQueue: { add: (name: string, data: unknown, opts: unknown) => Promise<void> } | null;
        cancelQueue: { add: (name: string, data: unknown, opts: unknown) => Promise<void> } | null;
        storage: SupabaseStorageService;
      };
      const lblSvc = labelService as unknown as { isProd: boolean };
      const stgSvc = storageService as unknown as { isProd: boolean; client: unknown };

      const origIsProd = svc.isProd;
      const origLblProd = lblSvc.isProd;
      const origStgProd = stgSvc.isProd;
      const origClient = stgSvc.client;

      const uploadedPaths: string[] = [];
      stgSvc.client = {
        storage: {
          from: () => ({
            upload: async (path: string) => {
              uploadedPaths.push(path);
              return { error: null };
            },
            createSignedUrl: async (path: string, expiresIn: number) => ({
              data: { signedUrl: `https://supabase.test/storage/v1/object/sign/labels/${path}?token=valid&exp=${expiresIn}` },
              error: null,
            }),
          }),
        },
      };

      svc.isProd = true;
      lblSvc.isProd = true;
      stgSvc.isProd = true;
      svc.bookingQueue = {
        add: async (name, data, opts) => {
          enqueuedJobs.push({ queue: 'shahnati-shipment-bookings', name, data, opts });
        },
      };
      svc.labelQueue = {
        add: async (name, data, opts) => {
          enqueuedJobs.push({ queue: 'shahnati-shipment-labels', name, data, opts });
        },
      };
      svc.cancelQueue = {
        add: async (name, data, opts) => {
          enqueuedJobs.push({ queue: 'shahnati-shipment-cancellations', name, data, opts });
        },
      };

      try {
        // 1. Booking enqueues on BullMQ (returns PENDING_BOOKING, does not bypass queue)
        const createSpy = jest.spyOn(adapter, 'createShipment');
        const bookRes = await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/book`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(201);

        expect(bookRes.body.shipmentStatus).toBe('PENDING_BOOKING');
        expect(createSpy).not.toHaveBeenCalled();
        expect(enqueuedJobs).toHaveLength(1);
        expect(enqueuedJobs[0]?.queue).toBe('shahnati-shipment-bookings');

        // Worker executes booking job + re-delivery is idempotent
        await shipmentsService.processBookingJob(shipmentId, merchantAId, merchantAUserId, {});
        await shipmentsService.processBookingJob(shipmentId, merchantAId, merchantAUserId, {});
        expect(createSpy).toHaveBeenCalledTimes(1);
        createSpy.mockRestore();

        // 2. Label generation enqueues on BullMQ (returns LABEL_PENDING)
        const labelRes = await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/label`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({ format: 'PDF' })
          .expect(201);

        expect(labelRes.body.status).toBe('LABEL_PENDING');
        expect(enqueuedJobs).toHaveLength(2);
        expect(enqueuedJobs[1]?.queue).toBe('shahnati-shipment-labels');

        // Worker executes label job + re-delivery is idempotent
        await shipmentsService.processLabelGeneration(
          shipmentId,
          merchantAId,
          merchantAUserId,
          LabelFormat.PDF,
        );
        await shipmentsService.processLabelGeneration(
          shipmentId,
          merchantAId,
          merchantAUserId,
          LabelFormat.PDF,
        );
        expect(uploadedPaths).toHaveLength(1);

        // 3. Cancellation enqueues on BullMQ (returns CANCEL_PENDING)
        const cancelSpy = jest.spyOn(adapter, 'cancelShipment');
        const cancelRes = await request(app.getHttpServer())
          .post(`/api/v1/shipments/${shipmentId}/cancel`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .send({ reason: 'Prod async cancel' })
          .expect(201);

        expect(cancelRes.body.shipmentStatus).toBe('CANCEL_PENDING');
        expect(cancelSpy).not.toHaveBeenCalled();
        expect(enqueuedJobs).toHaveLength(3);
        expect(enqueuedJobs[2]?.queue).toBe('shahnati-shipment-cancellations');

        // Worker executes cancel job + re-delivery is idempotent
        await shipmentsService.processCancellationJob(
          shipmentId,
          merchantAId,
          merchantAUserId,
          'Prod async cancel',
          'LABEL_READY',
          {},
        );
        await shipmentsService.processCancellationJob(
          shipmentId,
          merchantAId,
          merchantAUserId,
          'Prod async cancel',
          'LABEL_READY',
          {},
        );
        expect(cancelSpy).toHaveBeenCalledTimes(1);
        cancelSpy.mockRestore();

        // 4. Operation results & status remain persisted and queryable
        const finalRes = await request(app.getHttpServer())
          .get(`/api/v1/shipments/${shipmentId}`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(200);
        expect(finalRes.body.shipmentStatus).toBe('CANCELLED');

        const ops = await prisma.shipmentOperation.findMany({ where: { shipmentId } });
        expect(ops.map((o) => o.operationType)).toEqual(
          expect.arrayContaining([
            'CREATE_REQUESTED',
            'CARRIER_BOOKING_REQUESTED',
            'CARRIER_BOOKING_CONFIRMED',
            'LABEL_REQUESTED',
            'LABEL_STORED',
            'CANCEL_REQUESTED',
            'CANCEL_CONFIRMED',
          ]),
        );
      } finally {
        svc.isProd = origIsProd;
        lblSvc.isProd = origLblProd;
        stgSvc.isProd = origStgProd;
        stgSvc.client = origClient;
        svc.bookingQueue = null;
        svc.labelQueue = null;
        svc.cancelQueue = null;
      }
    });
  });

  describe('2. Private Label Access', () => {
    it('enforces server-side ownership before issuing limited-expiry Signed URL, blocks cross-tenant/path-guessing access, and fails closed without local fallback in production', async () => {
      const { shipmentId } = await createDraftShipment('PRIVATE-LBL');

      await request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/book`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/label`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ format: 'PDF' })
        .expect(201);

      const stgSvc = storageService as unknown as { isProd: boolean; client: unknown };
      const lblSvc = labelService as unknown as { isProd: boolean };
      const origClient = stgSvc.client;
      const origStgProd = stgSvc.isProd;
      const origLblProd = lblSvc.isProd;

      const createSignedUrlSpy = jest.fn(async (path: string, expiresIn: number) => ({
        data: {
          signedUrl: `https://supabase.test/storage/v1/object/sign/shahnati-private/${path}?token=abc&expires=${expiresIn}`,
        },
        error: null,
      }));

      stgSvc.client = {
        storage: {
          from: () => ({
            createSignedUrl: createSignedUrlSpy,
            upload: async () => ({ error: { message: 'Bucket unreachable' } }),
          }),
        },
      };
      stgSvc.isProd = true;
      lblSvc.isProd = true;

      try {
        // 1. Merchant B cannot access Merchant A's label -> 404 BEFORE createSignedUrl is called
        await request(app.getHttpServer())
          .get(`/api/v1/shipments/${shipmentId}/label`)
          .set('Authorization', `Bearer ${merchantBToken}`)
          .expect(404);
        expect(createSignedUrlSpy).not.toHaveBeenCalled();

        // 2. Path traversal / guessed path rejected
        await request(app.getHttpServer())
          .get(`/api/v1/shipments/..%2F${shipmentId}/label`)
          .set('Authorization', `Bearer ${merchantBToken}`)
          .expect(400);

        // 3. Merchant A gets limited-expiry Signed URL (120s) from private bucket
        const dlRes = await request(app.getHttpServer())
          .get(`/api/v1/shipments/${shipmentId}/label`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(200);

        expect(createSignedUrlSpy).toHaveBeenCalledTimes(1);
        expect(createSignedUrlSpy).toHaveBeenCalledWith(
          expect.stringMatching(new RegExp(`^merchants/${merchantAId}/shipments/${shipmentId}/labels/.*\\.pdf$`)),
          120,
        );
        expect(dlRes.body.expiresInSeconds).toBe(120);
        expect(dlRes.body.downloadUrl).toContain('token=abc&expires=120');

        // 4. Dev binary endpoint is blocked in production (503)
        await request(app.getHttpServer())
          .get(`/api/v1/shipments/${shipmentId}/label/file`)
          .set('Authorization', `Bearer ${merchantAToken}`)
          .expect(503);

        // 5. Expired/rejected signed URL or missing Supabase client fails closed (no local fallback)
        stgSvc.client = null;
        await expect(
          storageService.uploadPrivateFile(
            `merchants/${merchantAId}/shipments/${shipmentId}/labels/fail.pdf`,
            Buffer.from('%PDF-1.4'),
            'application/pdf',
          ),
        ).rejects.toThrow(ServiceUnavailableException);

        const localAttempt = join(
          process.cwd(),
          '.local-storage',
          'merchants',
          merchantAId,
          'shipments',
          shipmentId,
          'labels',
          'fail.pdf',
        );
        expect(existsSync(localAttempt)).toBe(false);
      } finally {
        stgSvc.client = origClient;
        stgSvc.isProd = origStgProd;
        lblSvc.isProd = origLblProd;
      }
    });
  });
});
