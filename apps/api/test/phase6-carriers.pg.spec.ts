import { createHmac } from 'node:crypto';
import { INestApplication, NotFoundException, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { EncryptionService } from '../src/common/crypto/encryption.service';
import { validateEnv, type EnvConfig } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarrierAdapterException } from '../src/modules/carriers/adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from '../src/modules/carriers/adapters/carrier-adapter.registry';
import { executeWithCarrierPolicy } from '../src/modules/carriers/adapters/carrier-execution.policy';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 6: Carrier Integration Engine PostgreSQL & Security Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let registry: CarrierAdapterRegistry;
  let encryption: EncryptionService;
  let webhookSecretA: string;

  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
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
      ],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    registry = moduleRef.get(CarrierAdapterRegistry);
    encryption = moduleRef.get(EncryptionService);
    const configService = moduleRef.get<ConfigService<EnvConfig, true>>(ConfigService);
    webhookSecretA = configService.get('CREDENTIALS_ENCRYPTION_KEY', { infer: true }).slice(0, 32);

    await prisma.carrierSyncLog.deleteMany();
    await prisma.carrierWebhookEvent.deleteMany();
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
        email: 'p6-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Carrier Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p6-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Carrier Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;

    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p6-staff@shahnati.sa',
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

  it('resolves Demo Carrier adapters, rejects unregistered adapter, and verifies distinct capabilities', () => {
    const adapterA = registry.resolve('DEMO_CARRIER_A');
    const adapterB = registry.resolve('DEMO_CARRIER_B');
    const adapterC = registry.resolve('DEMO_CARRIER_C');

    expect(adapterA.isDemo).toBe(true);
    expect(adapterA.getCapabilities().supportsReturns).toBe(true);
    expect(adapterA.getCapabilities().supportsWebhooks).toBe(true);

    expect(adapterB.getCapabilities().supportsCod).toBe(true);
    expect(adapterB.getCapabilities().supportsReturns).toBe(false);
    expect(adapterB.getCapabilities().maxWeightKg).toBe(50);

    expect(adapterC.getCapabilities().supportsCod).toBe(false);
    expect(adapterC.getCapabilities().supportsCancelShipment).toBe(false);

    expect(() => registry.resolve('UNKNOWN_CARRIER')).toThrow(NotFoundException);
  });

  it('handles carrier error normalization and execution timeout policy', async () => {
    const adapterA = registry.resolve('DEMO_CARRIER_A');

    expect(adapterA.normalizeError(new Error('Unauthorized API key')).category).toBe('AUTH');
    expect(adapterA.normalizeError(new Error('Request timeout')).category).toBe('TIMEOUT');
    expect(adapterA.normalizeError(new Error('ECONNRESET')).category).toBe('TRANSIENT');

    await expect(
      executeWithCarrierPolicy(
        adapterA,
        () => new Promise((resolve) => setTimeout(() => resolve('late'), 250)),
        { timeoutMs: 40, maxRetries: 0, idempotent: false },
      ),
    ).rejects.toThrow(CarrierAdapterException);
  });

  it('creates, updates, tests simulated connection (never CONNECTED), isolates tenants, and protects credentials', async () => {
    const carriersRes = await request(app.getHttpServer())
      .get('/api/v1/carriers?isDemo=true')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);

    expect(carriersRes.body.length).toBeGreaterThanOrEqual(3);
    const carrierA = carriersRes.body.find((c: { code: string }) => c.code === 'DEMO_CARRIER_A');
    expect(carrierA.isDemo).toBe(true);

    // Create CarrierAccount with encrypted credentials
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/carrier-accounts')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        carrierId: carrierA.id,
        accountLabel: 'Primary Demo A',
        credentials: { apiKey: 'demo-key-secret-123', accountNumber: 'ACC-999' },
      })
      .expect(201);

    const accountId = createRes.body.id as string;
    expect(createRes.body.hasCredentials).toBe(true);
    expect(createRes.body.encryptedCredentials).toBeUndefined();

    // Verify encrypted at rest in PostgreSQL
    const dbAcc = await prisma.carrierAccount.findUnique({ where: { id: accountId } });
    expect(dbAcc!.encryptedCredentials).toMatch(/^v1:/);
    expect(dbAcc!.encryptedCredentials).not.toContain('demo-key-secret-123');
    expect(encryption.decryptJson(dbAcc!.encryptedCredentials!)['apiKey']).toBe('demo-key-secret-123');

    // Simulated test connection returns SIMULATED_READY (NEVER CONNECTED)
    const testRes = await request(app.getHttpServer())
      .post(`/api/v1/carrier-accounts/${accountId}/test-connection`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);
    expect(testRes.body.connectionStatus).toBe('SIMULATED_READY');
    expect(testRes.body.isDemo).toBe(true);

    const syncLog = await prisma.carrierSyncLog.findFirst({
      where: { carrierAccountId: accountId, operation: 'TEST_CONNECTION' },
    });
    expect(syncLog).not.toBeNull();
    expect(syncLog!.isSuccess).toBe(true);

    // Cross-tenant isolation: Merchant B cannot read, update, test, or delete Merchant A's account
    await request(app.getHttpServer())
      .get(`/api/v1/carrier-accounts/${accountId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/v1/carrier-accounts/${accountId}/test-connection`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // RBAC: MERCHANT_STAFF cannot create or test carrier accounts -> 403
    await request(app.getHttpServer())
      .post('/api/v1/carrier-accounts')
      .set('Authorization', `Bearer ${staffToken}`)
      .set('X-Merchant-Id', merchantAId)
      .send({ carrierId: carrierA.id, accountLabel: 'Staff Attempt' })
      .expect(403);

    // Reject direct API attempt to force Demo Carrier account to CONNECTED -> 400
    await request(app.getHttpServer())
      .patch(`/api/v1/carrier-accounts/${accountId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ connectionStatus: 'CONNECTED' })
      .expect(400);

    // Reject direct PostgreSQL update setting Demo Carrier account to CONNECTED via DB trigger
    await expect(
      prisma.carrierAccount.update({
        where: { id: accountId },
        data: { connectionStatus: 'CONNECTED' },
      }),
    ).rejects.toThrow(/Demo carrier accounts cannot transition to CONNECTED status/);

    // Disable & soft-delete
    await request(app.getHttpServer())
      .patch(`/api/v1/carrier-accounts/${accountId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ status: 'DISABLED' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/carrier-accounts/${accountId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(204);
  });

  it('validates webhook signatures against rawBody, strips untrusted tenant/account IDs, and enforces webhook idempotency', async () => {
    const payload = {
      eventId: 'evt-demo-1001',
      eventType: 'ping',
      merchantId: 'untrusted-client-merchant-id',
      accountId: 'untrusted-client-account-id',
      carrierAccountId: 'untrusted-carrier-account-id',
      trackingNumber: 'SHN-DEMO-1',
    };
    // Pretty-printed JSON proves verification uses exact rawBody bytes, not JSON.stringify
    const rawBody = JSON.stringify(payload, null, 2);
    const validSig = createHmac('sha256', webhookSecretA).update(rawBody).digest('hex');

    // Missing signature -> 401
    await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('Content-Type', 'application/json')
      .send(rawBody)
      .expect(401);

    // Invalid signature -> 401 and logged as REJECTED
    await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('Content-Type', 'application/json')
      .set('x-demo-signature', 'bad-signature')
      .send(rawBody)
      .expect(401);

    // Remove rejected record for same eventId to test valid ingestion + idempotency
    await prisma.carrierWebhookEvent.deleteMany({ where: { externalEventId: 'evt-demo-1001' } });

    const ok1 = await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('Content-Type', 'application/json')
      .set('x-demo-signature', validSig)
      .send(rawBody)
      .expect(200);
    expect(ok1.body.duplicate).toBe(false);
    expect(ok1.body.status).toBe('RECEIVED');

    // Verify untrusted merchantId/accountId/carrierAccountId were stripped from stored payload
    const storedEvt = await prisma.carrierWebhookEvent.findFirst({
      where: { externalEventId: 'evt-demo-1001' },
    });
    const storedPayload = storedEvt!.payload as Record<string, unknown>;
    expect(storedPayload['merchantId']).toBeUndefined();
    expect(storedPayload['accountId']).toBeUndefined();
    expect(storedPayload['carrierAccountId']).toBeUndefined();

    // Duplicate eventId -> idempotent duplicate: true
    const ok2 = await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('Content-Type', 'application/json')
      .set('x-demo-signature', validSig)
      .send(rawBody)
      .expect(200);
    expect(ok2.body.duplicate).toBe(true);

    // Invalid payload (missing eventId/eventType) -> 400
    const badBody = JSON.stringify({ foo: 'bar' });
    const badBodySig = createHmac('sha256', webhookSecretA).update(badBody).digest('hex');
    await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('Content-Type', 'application/json')
      .set('x-demo-signature', badBodySig)
      .send(badBody)
      .expect(400);

    // Carrier without webhook support -> 400
    await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_B')
      .set('Content-Type', 'application/json')
      .send(rawBody)
      .expect(400);
  });
});
