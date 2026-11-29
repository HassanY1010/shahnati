import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { validateEnv } from '../src/config/env.validation';
import { AdminModule } from '../src/modules/admin/admin.module';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { FinanceModule } from '../src/modules/finance/finance.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { StoresModule } from '../src/modules/stores/stores.module';
import { SubscriptionsModule } from '../src/modules/subscriptions/subscriptions.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';
import { SupabaseStorageService } from '../src/storage/supabase-storage.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 13: Security Hardening & Attack Simulation Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: SupabaseStorageService;

  let merchantAToken: string;
  let merchantARefresh: string;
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
        AuditModule,
        AuthModule,
        StoresModule,
        OrdersModule,
        CarriersModule,
        FinanceModule,
        SubscriptionsModule,
        AdminModule,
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
    storage = moduleRef.get(SupabaseStorageService);

    await prisma.codCollection.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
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
        email: 'p13-sec-a@shahnati.sa',
        password: 'SecPass#2026',
        fullName: 'Sec Merchant A',
        merchantName: 'Sec Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantARefresh = regA.body.refreshToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p13-sec-b@shahnati.sa',
        password: 'SecPass#2026',
        fullName: 'Sec Merchant B',
        merchantName: 'Sec Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;
  }, 30000);

  afterAll(async () => {
    await prisma.codCollection.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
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

  it('prevents Cross-Tenant IDOR, X-Merchant-Id spoofing, Mass Assignment, SQLi, Path Traversal, Webhook Forgery, Negative Amounts, and Refresh Token Reuse', async () => {
    // 1. Cross-Tenant X-Merchant-Id spoofing -> 403
    await request(app.getHttpServer())
      .get('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('X-Merchant-Id', merchantBId)
      .expect(403);

    // 2. Mass Assignment / unknown fields rejected (forbidNonWhitelisted -> 400)
    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ name: 'Legit', platform: 'MANUAL', merchantId: merchantBId, isAdmin: true })
      .expect(400);

    // 3. SQL Injection attempt in UUID param -> rejected (400)
    await request(app.getHttpServer())
      .get("/api/v1/stores/' OR '1'='1")
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(400);

    // 4. Negative financial amount rejected -> 400
    await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ amount: '-500.00', reference: 'NEG-HACK' })
      .expect(400);

    // 5. Path Traversal rejected by SupabaseStorageService
    await expect(
      storage.uploadPrivateFile('../../etc/passwd', Buffer.from('evil'), 'text/plain'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      storage.downloadPrivateFile('merchants/a/../../secret.txt'),
    ).rejects.toBeInstanceOf(BadRequestException);

    // 6. Webhook Signature Forgery rejected (400/401/404)
    await request(app.getHttpServer())
      .post('/api/v1/webhooks/carriers/DEMO_CARRIER_A')
      .set('x-shahnati-signature', 'forged-hmac-signature')
      .send({ eventId: 'evt-forge-1', eventType: 'TRACKING', trackingNumber: 'SHN-A-1' })
      .expect((res) => {
        expect([400, 401, 404]).toContain(res.status);
      });

    // 7. Privilege escalation: Merchant cannot access Admin routes (403)
    await request(app.getHttpServer())
      .get('/api/v1/admin/merchants')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    // 8. Refresh Token Rotation & Reuse Detection revokes family
    const refresh1 = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: merchantARefresh })
      .expect(200);
    expect(refresh1.body.refreshToken).toBeTruthy();

    // Wait/expire grace window so reuse detection triggers immediately
    await prisma.refreshSession.updateMany({
      where: { user: { email: 'p13-sec-a@shahnati.sa' } },
      data: { graceExpiresAt: new Date(Date.now() - 60_000) },
    });

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: merchantARefresh })
      .expect(401);

    // Subsequent use of rotated token is ALSO rejected because family was revoked!
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refresh1.body.refreshToken })
      .expect(401);

    // 9. Suspended merchant access blocked
    await prisma.merchant.update({
      where: { id: merchantBId },
      data: { status: 'SUSPENDED' },
    });
    await request(app.getHttpServer())
      .get('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(403);

    expect(merchantAId).toBeTruthy();
  });
});
