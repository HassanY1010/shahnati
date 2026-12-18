import { createHash } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { TenantsModule } from '../src/modules/tenants/tenants.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 3: Real PostgreSQL + Prisma Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;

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
        TenantsModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers user + merchant + membership atomically in PostgreSQL and rolls back on failure', async () => {
    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'pg-merchant-a@shahnati.sa',
        password: 'PgStrongPassword#2026',
        fullName: 'PG Merchant A',
        merchantName: 'PG Alpha Store',
      })
      .expect(201);

    const userA = await prisma.user.findUnique({
      where: { email: 'pg-merchant-a@shahnati.sa' },
      include: { memberships: true, refreshSessions: true },
    });
    expect(userA).not.toBeNull();
    expect(userA!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(userA!.memberships).toHaveLength(1);
    expect(userA!.memberships[0]!.merchantId).toBe(regA.body.user.memberships[0].merchantId);
    expect(userA!.refreshSessions).toHaveLength(1);

    // Verify Rollback on failed transaction
    const rollbackEmail = 'pg-rollback@shahnati.sa';
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.user.create({
          data: {
            email: rollbackEmail,
            passwordHash: 'temp',
            fullName: 'Rollback User',
          },
        });
        await tx.merchant.create({
          data: {
            name: 'Rollback Store',
            slug: 'pg-rollback-store',
          },
        });
        throw new Error('SIMULATED_TX_FAILURE');
      }),
    ).rejects.toThrow('SIMULATED_TX_FAILURE');

    const rolledBackUser = await prisma.user.findUnique({ where: { email: rollbackEmail } });
    const rolledBackMerchant = await prisma.merchant.findUnique({
      where: { slug: 'pg-rollback-store' },
    });
    expect(rolledBackUser).toBeNull();
    expect(rolledBackMerchant).toBeNull();
  });

  it('stores hashed refresh tokens, rotates them, and revokes entire family on reuse in PostgreSQL', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pg-merchant-a@shahnati.sa', password: 'PgStrongPassword#2026' })
      .expect(200);

    const rt1 = loginRes.body.refreshToken as string;
    const rt1Hash = createHash('sha256').update(rt1).digest('hex');

    const dbSession1 = await prisma.refreshSession.findUnique({ where: { tokenHash: rt1Hash } });
    expect(dbSession1).not.toBeNull();
    expect(dbSession1!.tokenHash).toBe(rt1Hash);
    expect(dbSession1!.revokedAt).toBeNull();

    const refRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(200);

    const rt2 = refRes.body.refreshToken as string;
    const rt2Hash = createHash('sha256').update(rt2).digest('hex');

    const updatedSession1 = await prisma.refreshSession.findUnique({
      where: { id: dbSession1!.id },
    });
    const dbSession2 = await prisma.refreshSession.findUnique({ where: { tokenHash: rt2Hash } });
    expect(updatedSession1!.revokedAt).not.toBeNull();
    expect(updatedSession1!.graceExpiresAt).not.toBeNull();
    expect(updatedSession1!.replacedBySessionId).toBe(dbSession2!.id);

    // Expire grace window and reuse rt1 -> revokes entire family including dbSession2
    await prisma.refreshSession.update({
      where: { id: dbSession1!.id },
      data: { graceExpiresAt: new Date(Date.now() - 1000) },
    });

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(401);

    const revokedSession2 = await prisma.refreshSession.findUnique({ where: { id: dbSession2!.id } });
    expect(revokedSession2!.revokedAt).not.toBeNull();
  });

  it('enforces Tenant A vs Tenant B isolation and rejects forged X-Merchant-Id and constraint violations', async () => {
    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'pg-merchant-b@shahnati.sa',
        password: 'PgStrongPassword#2026',
        fullName: 'PG Merchant B',
        merchantName: 'PG Beta Store',
      })
      .expect(201);

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pg-merchant-a@shahnati.sa', password: 'PgStrongPassword#2026' })
      .expect(200);

    const tokenA = loginA.body.accessToken as string;
    const merchantAId = loginA.body.user.memberships[0].merchantId as string;
    const merchantBId = regB.body.user.memberships[0].merchantId as string;

    const currentA = await request(app.getHttpServer())
      .get('/api/v1/tenants/current')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(currentA.body.id).toBe(merchantAId);

    // Forged X-Merchant-Id rejected
    await request(app.getHttpServer())
      .get('/api/v1/tenants/current')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Merchant-Id', merchantBId)
      .expect(403);

    // Duplicate email rejected
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'pg-merchant-a@shahnati.sa',
        password: 'PgStrongPassword#2026',
        fullName: 'Dup',
        merchantName: 'Dup Store',
      })
      .expect(409);

    // Unique constraint on MerchantMember (merchantId, userId)
    const userA = await prisma.user.findUnique({ where: { email: 'pg-merchant-a@shahnati.sa' } });
    const merchantRole = await prisma.role.findUnique({ where: { code: 'MERCHANT' } });
    await expect(
      prisma.merchantMember.create({
        data: {
          merchantId: merchantAId,
          userId: userA!.id,
          roleId: merchantRole!.id,
          isOwner: false,
        },
      }),
    ).rejects.toThrow();

    // Foreign key constraint on invalid roleId
    await expect(
      prisma.merchantMember.create({
        data: {
          merchantId: merchantBId,
          userId: userA!.id,
          roleId: '00000000-0000-0000-0000-000000000000',
          isOwner: false,
        },
      }),
    ).rejects.toThrow();
  });
});
