import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import Decimal from 'decimal.js';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { RateCalculatorService } from '../src/modules/rates/rate-calculator.service';
import { RatesModule } from '../src/modules/rates/rates.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 7: Rates & Shipping Engine PostgreSQL Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let calculator: RateCalculatorService;

  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffToken: string;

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
        CarriersModule,
        RatesModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    calculator = moduleRef.get(RateCalculatorService);

    await prisma.shippingQuoteItem.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.shippingRateRule.deleteMany();
    await prisma.shippingRate.deleteMany();
    await prisma.shippingPricingConfig.deleteMany();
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
        email: 'p7-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Rates Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p7-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Rates Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p7-staff@shahnati.sa',
        password: 'StaffPass#2026',
        fullName: 'Staff A',
        merchantName: 'Staff Temp',
      })
      .expect(201);
    staffToken = regStaff.body.accessToken as string;

    const staffRole = await prisma.role.findUnique({ where: { code: 'MERCHANT_STAFF' } });
    await prisma.merchantMember.create({
      data: {
        merchantId: merchantAId,
        userId: regStaff.body.user.id as string,
        roleId: staffRole!.id,
        isOwner: false,
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('computes volumetric weight with different divisors and exact Decimal precision', () => {
    // 33.5 * 22.4 * 18.2 = 13657.28 / 5000 = 2.731456 -> 2.731
    expect(calculator.computeVolumetricWeight('33.5', '22.4', '18.2', 5000)).toBe('2.731');
    // 13657.28 / 6000 = 2.276213... -> 2.276
    expect(calculator.computeVolumetricWeight('33.5', '22.4', '18.2', 6000)).toBe('2.276');

    expect(calculator.computeChargeableWeight('1.500', '2.731', '0.500')).toBe('2.731');
    expect(calculator.computeChargeableWeight('0.200', '0.100', '0.500')).toBe('0.500');
  });

  it('compares 3 Demo Carriers, verifies VAT/fees/sorting, idempotency, and rejects price tampering', async () => {
    // Client attempting to tamper with price -> rejected 400
    await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.5',
        paymentMethod: 'PREPAID',
        totalPrice: '1.00',
      })
      .expect(400);

    // Valid quote across all 3 Demo Carriers (Riyadh -> Jeddah, PREPAID, 2.5kg)
    const res1 = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'quote-batch-1')
      .send({
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.5',
        lengthCm: '20',
        widthCm: '20',
        heightCm: '15',
        paymentMethod: 'PREPAID',
      })
      .expect(201);

    expect(res1.body.quotes).toHaveLength(3);
    const quotes = res1.body.quotes as Array<{
      id: string;
      carrierCode: string;
      basePrice: string;
      additionalCharges: string;
      vatAmount: string;
      totalPrice: string;
      source: string;
      isDemo: boolean;
    }>;

    // Cheapest is DEMO_CARRIER_C (14.00 + 15% VAT = 16.10), Fastest is DEMO_CARRIER_A
    const quoteC = quotes.find((q) => q.carrierCode === 'DEMO_CARRIER_C')!;
    const quoteA = quotes.find((q) => q.carrierCode === 'DEMO_CARRIER_A')!;
    expect(quoteC.totalPrice).toBe('16.1');
    expect(new Decimal(quoteC.totalPrice).toFixed(2)).toBe('16.10');
    expect(res1.body.cheapestQuoteId).toBe(quoteC.id);
    expect(res1.body.fastestQuoteId).toBe(quoteA.id);
    expect(quotes.every((q) => q.isDemo && q.source === 'DEMO_SIMULATED')).toBe(true);

    // Idempotent retry returns exact same quote IDs
    const res2 = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'quote-batch-1')
      .send({
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.5',
        paymentMethod: 'PREPAID',
      })
      .expect(201);
    expect(res2.body.quotes.map((q: { id: string }) => q.id)).toEqual(quotes.map((q) => q.id));

    // Cross-tenant isolation: Merchant B cannot read Merchant A's quote -> 404
    await request(app.getHttpServer())
      .get(`/api/v1/rates/quotes/${quoteA.id}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // Expiration check: expire quoteA in PostgreSQL and verify GET returns EXPIRED
    await prisma.shippingQuote.update({
      where: { id: quoteA.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const expiredRes = await request(app.getHttpServer())
      .get(`/api/v1/rates/quotes/${quoteA.id}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(expiredRes.body.status).toBe('EXPIRED');
  });

  it('calculates COD, extra weight, remote area fees, respects capabilities, and isolates carrier failure', async () => {
    // Riyadh -> Tabuk (NORTHERN remote zone), COD 250.50 SAR, 7.5kg
    // DEMO_CARRIER_A supports all 5 zones + COD:
    // Base 24.00 + Extra 3kg*3.50=10.50 + Remote 10.00 + COD (5.00 + 250.50*0.015=8.76) + Fuel (24*0.05=1.20)
    // Subtotal = 24.00 + 30.46 = 54.46, VAT 15% = 8.17, Total = 62.63
    // DEMO_CARRIER_B & C fail (unsupported NORTHERN zone / COD) without crashing DEMO_CARRIER_A!
    const remoteRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        originCity: 'الرياض',
        destinationCity: 'تبوك',
        actualWeightKg: '7.5',
        paymentMethod: 'COD',
        codAmount: '250.50',
      })
      .expect(201);

    expect(remoteRes.body.quotes).toHaveLength(1);
    expect(remoteRes.body.quotes[0].carrierCode).toBe('DEMO_CARRIER_A');
    expect(new Decimal(remoteRes.body.quotes[0].totalPrice).toFixed(2)).toBe('62.63');
    expect(remoteRes.body.failedCarriers.length).toBeGreaterThanOrEqual(2);

    // Unsupported city -> 400
    await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        originCity: 'الرياض',
        destinationCity: 'UnknownCityXYZ',
        actualWeightKg: '2.0',
        paymentMethod: 'PREPAID',
      })
      .expect(400);

    // RBAC: MERCHANT_STAFF cannot update pricing-config -> 403
    await request(app.getHttpServer())
      .put('/api/v1/rates/pricing-config')
      .set('Authorization', `Bearer ${staffToken}`)
      .set('X-Merchant-Id', merchantAId)
      .send({
        markupType: 'FLAT',
        markupValue: '5.00',
        vatPercent: '15.00',
        applyVat: true,
      })
      .expect(403);
  });

  it('enforces tenant isolation on rate cards & pricing config, configurable VAT, and exact DB item summation', async () => {
    const carrierA = await prisma.carrier.findUnique({ where: { code: 'DEMO_CARRIER_A' } });
    const serviceA = await prisma.shippingService.findFirst({ where: { carrierId: carrierA!.id } });

    // Merchant A creates a private Rate Card
    const cardRes = await request(app.getHttpServer())
      .post('/api/v1/rates/cards')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        carrierId: carrierA!.id,
        serviceId: serviceA!.id,
        name: 'Merchant A Private Card',
        rules: [
          {
            minWeightKg: '0',
            maxWeightKg: '30',
            baseWeightKg: '5',
            basePrice: '20.00',
          },
        ],
      })
      .expect(201);
    const rateCardId = cardRes.body.id as string;

    // Merchant A configures custom markup (3.25 SAR) and custom configurable VAT (5.00%)
    await request(app.getHttpServer())
      .put('/api/v1/rates/pricing-config')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        markupType: 'FLAT',
        markupValue: '3.25',
        vatPercent: '5.00',
        applyVat: true,
      })
      .expect(200);

    // Merchant B cannot see or toggle Merchant A's rate card, and sees own default pricing config
    const listB = await request(app.getHttpServer())
      .get('/api/v1/rates/cards')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(listB.body.total).toBe(0);

    await request(app.getHttpServer())
      .patch(`/api/v1/rates/cards/${rateCardId}/status`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .send({ isActive: false })
      .expect(404);

    const cfgB = await request(app.getHttpServer())
      .get('/api/v1/rates/pricing-config')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(cfgB.body.markupValue).toBe('0.00');

    // Merchant A cannot forge X-Merchant-Id of Merchant B -> 403
    await request(app.getHttpServer())
      .get('/api/v1/rates/cards')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('X-Merchant-Id', merchantBId)
      .expect(403);

    // Reject tampering with basePrice, vatAmount, markupAmount
    for (const field of ['basePrice', 'vatAmount', 'markupAmount']) {
      await request(app.getHttpServer())
        .post('/api/v1/rates/quote')
        .set('Authorization', `Bearer ${merchantAToken}`)
        .send({
          originCity: 'الرياض',
          destinationCity: 'جدة',
          actualWeightKg: '2.0',
          paymentMethod: 'PREPAID',
          [field]: '0.01',
        })
        .expect(400);
    }

    // Generate quote with Merchant A's custom 5% VAT + 3.25 markup and verify PostgreSQL item sum === totalPrice
    const customQuoteRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.0',
        paymentMethod: 'PREPAID',
      })
      .expect(201);

    const qA = customQuoteRes.body.quotes.find(
      (q: { carrierCode: string }) => q.carrierCode === 'DEMO_CARRIER_A',
    );
    const dbQuote = await prisma.shippingQuote.findUnique({
      where: { id: qA.id },
      include: { items: true },
    });
    const sumItems = dbQuote!.items.reduce(
      (acc, item) => acc.plus(item.amount.toString()),
      new Decimal(0),
    );
    expect(sumItems.toFixed(2)).toBe(new Decimal(dbQuote!.totalPrice.toString()).toFixed(2));
  });
});
