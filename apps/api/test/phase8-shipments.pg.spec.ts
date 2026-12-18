import {
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarrierAdapterException } from '../src/modules/carriers/adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from '../src/modules/carriers/adapters/carrier-adapter.registry';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { RatesModule } from '../src/modules/rates/rates.module';
import { assertValidShipmentTransition } from '../src/modules/shipments/shipment-state-machine';
import { ShipmentsModule } from '../src/modules/shipments/shipments.module';
import { ShipmentsService } from '../src/modules/shipments/shipments.service';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 8: Shipment Lifecycle & Labels PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let shipmentsService: ShipmentsService;
  let adapterRegistry: CarrierAdapterRegistry;

  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffToken: string;

  let storeAId: string;
  let storeBId: string;
  let demoCarrierId: string;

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
    await prisma.shippingRateRule.deleteMany();
    await prisma.shippingRate.deleteMany();
    await prisma.shippingPricingConfig.deleteMany();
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
        email: 'p8-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Shipments Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p8-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Shipments Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p8-staff@shahnati.sa',
        password: 'StaffPass#2026',
        fullName: 'Staff User',
        merchantName: 'Staff Temp',
      })
      .expect(201);
    const staffUserId = regStaff.body.user.id as string;

    const viewerRole = await prisma.role.upsert({
      where: { code: 'TEST_SHIPMENT_VIEWER' },
      update: {},
      create: {
        code: 'TEST_SHIPMENT_VIEWER',
        nameAr: 'مشاهد شحنات',
        nameEn: 'Shipment Viewer',
        scope: 'TENANT',
      },
    });
    const readPerm = await prisma.permission.findUniqueOrThrow({ where: { code: 'shipments:read' } });
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: viewerRole.id, permissionId: readPerm.id } },
      update: {},
      create: { roleId: viewerRole.id, permissionId: readPerm.id },
    });

    await prisma.merchantMember.deleteMany({ where: { userId: staffUserId } });
    await prisma.userRole.deleteMany({ where: { userId: staffUserId } });
    await prisma.merchantMember.create({
      data: {
        merchantId: merchantAId,
        userId: staffUserId,
        roleId: viewerRole.id,
        isOwner: false,
      },
    });
    await prisma.userRole.create({
      data: { userId: staffUserId, roleId: viewerRole.id },
    });

    const staffLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'p8-staff@shahnati.sa', password: 'StaffPass#2026' })
      .expect(200);
    staffToken = staffLogin.body.accessToken as string;

    const storeA = await prisma.store.create({
      data: {
        merchantId: merchantAId,
        name: 'Store A',
        platform: 'MANUAL',
        status: 'ACTIVE',
      },
    });
    storeAId = storeA.id;

    const storeB = await prisma.store.create({
      data: {
        merchantId: merchantBId,
        name: 'Store B',
        platform: 'MANUAL',
        status: 'ACTIVE',
      },
    });
    storeBId = storeB.id;

    const demoCarrier = await prisma.carrier.findFirstOrThrow({
      where: { isDemo: true, status: 'ACTIVE' },
    });
    demoCarrierId = demoCarrier.id;

    await prisma.carrierAccount.create({
      data: {
        merchantId: merchantAId,
        carrierId: demoCarrierId,
        accountLabel: 'Demo Account A',
        externalAccountId: 'DEMO-A-001',
        status: 'ACTIVE',
      },
    });

    await prisma.carrierAccount.create({
      data: {
        merchantId: merchantBId,
        carrierId: demoCarrierId,
        accountLabel: 'Demo Account B',
        externalAccountId: 'DEMO-B-001',
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  async function createOrderForMerchant(
    mId: string,
    sId: string,
    suffix: string,
  ) {
    return prisma.order.create({
      data: {
        merchantId: mId,
        storeId: sId,
        orderNumber: `ORD-P8-${suffix}`,
        paymentMethod: 'PREPAID',
        subtotal: 150,
        shippingAmount: 25,
        totalAmount: 175,
        currency: 'SAR',
        items: {
          create: [
            {
              sku: `SKU-${suffix}`,
              name: 'منتج تجريبي',
              quantity: 2,
              unitPrice: 75,
              totalAmount: 150,
            },
          ],
        },
      },
    });
  }

  async function createQuoteForMerchant(
    token: string,
    orderId?: string,
    preferredCarrierCode?: string,
  ): Promise<{ id: string; carrierId: string; totalPrice: string }> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${token}`)
      .send({
        orderId,
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.5',
        lengthCm: '30',
        widthCm: '20',
        heightCm: '15',
        paymentMethod: 'PREPAID',
      })
      .expect(201);
    const quotes = res.body.quotes as Array<{
      id: string;
      carrierId: string;
      carrierCode: string;
      totalPrice: string;
    }>;
    const quote =
      (preferredCarrierCode
        ? quotes.find((q) => q.carrierCode === preferredCarrierCode)
        : undefined) ?? quotes[0];
    if (!quote) throw new Error('No quote returned');
    return { id: quote.id, carrierId: quote.carrierId, totalPrice: quote.totalPrice };
  }

  it('enforces state machine legal & illegal transitions', () => {
    expect(() => assertValidShipmentTransition('DRAFT', 'PENDING_BOOKING')).not.toThrow();
    expect(() => assertValidShipmentTransition('BOOKED', 'LABEL_PENDING')).not.toThrow();
    expect(() => assertValidShipmentTransition('DRAFT', 'LABEL_READY')).toThrow(
      BadRequestException,
    );
    expect(() => assertValidShipmentTransition('CANCELLED', 'BOOKED')).toThrow(
      BadRequestException,
    );
  });

  it('creates shipment from valid Order + Quote, snapshots items, ignores client prices, and enforces Idempotency-Key', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '1');
    const quote = await createQuoteForMerchant(merchantAToken, order.id);

    const payload = {
      orderId: order.id,
      shippingQuoteId: quote.id,
      pickupAddress: {
        contactName: 'مستودع الرياض',
        phone: '+966500000001',
        city: 'الرياض',
        street: 'طريق الملك فهد',
      },
      deliveryAddress: {
        contactName: 'سارة العتيبي',
        phone: '+966551234567',
        city: 'جدة',
        street: 'حي الروضة',
      },
    };

    const res1 = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-p8-create-1')
      .send(payload)
      .expect(201);

    expect(res1.body.shipmentStatus).toBe('DRAFT');
    expect(res1.body.shippingCost).toBe(quote.totalPrice);
    expect(res1.body.isDemo).toBe(true);
    expect(res1.body.items).toHaveLength(1);
    expect(res1.body.items[0].sku).toBe('SKU-1');

    // Replay same Idempotency-Key returns same shipment
    const res2 = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-p8-create-1')
      .send(payload)
      .expect(201);
    expect(res2.body.id).toBe(res1.body.id);

    // Duplicate active shipment for same order without same idempotency key -> 409
    await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-p8-create-dup')
      .send(payload)
      .expect(409);
  });

  it('rejects expired ShippingQuote and cross-tenant Order/Quote', async () => {
    const orderA = await createOrderForMerchant(merchantAId, storeAId, '2');
    const quoteA = await createQuoteForMerchant(merchantAToken, orderA.id);
    const quoteB = await createQuoteForMerchant(merchantBToken);

    // Cross-tenant quote rejected
    await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: orderA.id,
        shippingQuoteId: quoteB.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(404);

    // Cross-tenant order rejected
    const orderB = await createOrderForMerchant(merchantBId, storeBId, '3');
    await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: orderB.id,
        shippingQuoteId: quoteA.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(404);

    // Expired quote rejected
    await prisma.shippingQuote.update({
      where: { id: quoteA.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: orderA.id,
        shippingQuoteId: quoteA.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(400);
  });

  it('prevents concurrent double-booking via SELECT ... FOR UPDATE, books Demo shipment, generates & downloads valid PDF label, and isolates label from Merchant B', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '4');
    const quote = await createQuoteForMerchant(merchantAToken, order.id);

    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'متجر شحنتي', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'سارة العتيبي', phone: '+966551234567', city: 'جدة', street: 'حي الروضة' },
      })
      .expect(201);

    const shipmentId = created.body.id as string;

    // Concurrent booking attempts
    const [b1, b2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/book`)
        .set('Authorization', `Bearer ${merchantAToken}`),
      request(app.getHttpServer())
        .post(`/api/v1/shipments/${shipmentId}/book`)
        .set('Authorization', `Bearer ${merchantAToken}`),
    ]);

    const statuses = [b1.status, b2.status].sort((a, b) => a - b);
    expect(statuses[0]).toBe(201);
    expect([400, 409]).toContain(statuses[1]);

    const afterBook = await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(afterBook.body.shipmentStatus).toBe('BOOKED');
    expect(afterBook.body.trackingNumber).toBeTruthy();

    // Generate PDF label
    const labelRes = await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/label`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ format: 'PDF' })
      .expect(201);

    expect(labelRes.body.status).toBe('READY');
    expect(labelRes.body.storagePath).toMatch(
      new RegExp(`^merchants/${merchantAId}/shipments/${shipmentId}/labels/.*\\.pdf$`),
    );
    expect(labelRes.body.fileSize).toBeGreaterThan(500);

    // Download URL & binary PDF verification
    const dlMeta = await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}/label`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(dlMeta.body.downloadUrl).toContain(`/shipments/${shipmentId}/label/file`);

    const pdfRes = await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}/label/file`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect((pdfRes.body as Buffer).subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Cross-tenant label download blocked
    await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}/label`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}/label/file`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);
  });

  it('transitions to BOOKING_UNKNOWN on carrier timeout and blocks blind retry', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '5');
    const quote = await createQuoteForMerchant(merchantAToken, order.id);

    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    const shipmentId = created.body.id as string;
    const carrier = await prisma.carrier.findUniqueOrThrow({ where: { id: quote.carrierId } });
    const adapter = adapterRegistry.resolve(carrier.adapterKey);
    const spy = jest.spyOn(adapter, 'createShipment').mockRejectedValueOnce(
      new CarrierAdapterException({
        category: 'TIMEOUT',
        code: 'CARRIER_TIMEOUT',
        message: 'Carrier gateway timeout',
        retryable: true,
      }),
    );

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/book`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(503);

    spy.mockRestore();

    const afterTimeout = await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(afterTimeout.body.shipmentStatus).toBe('BOOKING_UNKNOWN');

    // Blind retry is blocked
    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/book`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(400);
  });

  it('reverts CANCEL_PENDING when carrier cancel fails, and cancels cleanly when carrier cancel succeeds', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '6');
    const quote = await createQuoteForMerchant(merchantAToken, order.id, 'DEMO_CARRIER_A');

    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);
    const shipmentId = created.body.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/book`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);

    const carrier = await prisma.carrier.findUniqueOrThrow({ where: { id: quote.carrierId } });
    const adapter = adapterRegistry.resolve(carrier.adapterKey);
    const failSpy = jest.spyOn(adapter, 'cancelShipment').mockResolvedValueOnce({
      cancelled: false,
      isDemo: true,
      message: 'Carrier rejected cancel',
    });

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/cancel`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ reason: 'Customer cancelled' })
      .expect(400);

    failSpy.mockRestore();

    const reverted = await request(app.getHttpServer())
      .get(`/api/v1/shipments/${shipmentId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(reverted.body.shipmentStatus).toBe('BOOKED');

    // Now succeed
    const cancelled = await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/cancel`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ reason: 'Customer cancelled confirmed' })
      .expect(201);
    expect(cancelled.body.shipmentStatus).toBe('CANCELLED');
  });

  it('enforces RBAC permissions for STAFF role', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '7');
    const quote = await createQuoteForMerchant(merchantAToken, order.id);
    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${created.body.id}/book`)
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(403);
  });

  it('fails closed in production when Redis/BullMQ is unconfigured', async () => {
    const order = await createOrderForMerchant(merchantAId, storeAId, '8');
    const quote = await createQuoteForMerchant(merchantAToken, order.id);
    const created = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${created.body.id}/book`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);

    const serviceRecord = shipmentsService as unknown as { isProd: boolean };
    const origIsProd = serviceRecord.isProd;
    serviceRecord.isProd = true;
    try {
      await request(app.getHttpServer())
        .post(`/api/v1/shipments/${created.body.id}/label`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({ format: 'PDF' })
        .expect(503);
    } finally {
      serviceRecord.isProd = origIsProd;
    }
  });
});
