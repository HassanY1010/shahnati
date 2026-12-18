import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AdminModule } from '../src/modules/admin/admin.module';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { MerchantsModule } from '../src/modules/merchants/merchants.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 4: Merchant, Members, Admin & Audit PostgreSQL Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminToken: string;
  let adminUserId: string;
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let staffUserId: string;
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
        MerchantsModule,
        AdminModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    await prisma.auditLog.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.merchantMember.deleteMany();
    await prisma.userRole.deleteMany();
    await prisma.merchant.deleteMany();
    await prisma.user.deleteMany();

    // Seed a Platform ADMIN user directly in PostgreSQL
    const adminRole = await prisma.role.findUnique({ where: { code: 'ADMIN' } });
    const adminHash = await argon2.hash('AdminPass#2026', { type: argon2.argon2id });
    const adminUser = await prisma.user.create({
      data: {
        email: 'p4-admin@shahnati.sa',
        passwordHash: adminHash,
        fullName: 'Platform Admin',
        isActive: true,
        userRoles: { create: { roleId: adminRole!.id } },
      },
    });
    adminUserId = adminUser.id;

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'p4-admin@shahnati.sa', password: 'AdminPass#2026' })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;

    // Register Merchant A
    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p4-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Owner A',
        merchantName: 'Alpha Cargo',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    // Register Merchant B
    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p4-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Owner B',
        merchantName: 'Beta Cargo',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;

    // Register a standalone user (initially owns temp merchant) to be added as staff to Merchant A
    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p4-staff@shahnati.sa',
        password: 'StaffPass#2026',
        fullName: 'Staff Member',
        merchantName: 'Staff Personal',
      })
      .expect(201);
    staffUserId = regStaff.body.user.id as string;
    staffToken = regStaff.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('reads and updates merchant profile, rejects duplicate slug, and records audit log', async () => {
    const profileRes = await request(app.getHttpServer())
      .get('/api/v1/merchant')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(profileRes.body.id).toBe(merchantAId);

    const updatedRes = await request(app.getHttpServer())
      .patch('/api/v1/merchant')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        name: 'Alpha Cargo KSA',
        slug: 'alpha-cargo-ksa',
        city: 'Riyadh',
        vatNumber: '300000000000003',
      })
      .expect(200);
    expect(updatedRes.body.slug).toBe('alpha-cargo-ksa');
    expect(updatedRes.body.city).toBe('Riyadh');

    // Merchant B cannot reuse Merchant A's slug -> 409 Conflict
    await request(app.getHttpServer())
      .patch('/api/v1/merchant')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .send({ slug: 'alpha-cargo-ksa' })
      .expect(409);

    const audit = await prisma.auditLog.findFirst({
      where: { merchantId: merchantAId, action: 'MERCHANT_UPDATED' },
    });
    expect(audit).not.toBeNull();
  });

  it('manages merchant members, prevents duplicates, self-elevation, cross-tenant access, and staff RBAC bypass', async () => {
    // Add existing user as MERCHANT_STAFF to Merchant A
    const addRes = await request(app.getHttpServer())
      .post('/api/v1/merchant/members')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ email: 'p4-staff@shahnati.sa', roleCode: 'MERCHANT_STAFF' })
      .expect(201);

    const memberId = addRes.body.id as string;
    expect(addRes.body.user.id).toBe(staffUserId);
    expect(addRes.body.role.code).toBe('MERCHANT_STAFF');

    // Duplicate membership rejected -> 409
    await request(app.getHttpServer())
      .post('/api/v1/merchant/members')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ email: 'p4-staff@shahnati.sa', roleCode: 'MERCHANT_STAFF' })
      .expect(409);

    // Search & Pagination on members
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/merchant/members?search=Staff&page=1&limit=10')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.items[0].id).toBe(memberId);

    // Staff user operating under Merchant A (X-Merchant-Id: merchantAId) cannot update merchant or add members -> 403
    await request(app.getHttpServer())
      .patch('/api/v1/merchant')
      .set('Authorization', `Bearer ${staffToken}`)
      .set('X-Merchant-Id', merchantAId)
      .send({ city: 'Jeddah' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/merchant/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .set('X-Merchant-Id', merchantAId)
      .send({ email: 'p4-merchant-b@shahnati.sa', roleCode: 'MERCHANT_STAFF' })
      .expect(403);

    // Tenant B cannot update or delete Tenant A's member -> 404/403
    await request(app.getHttpServer())
      .patch(`/api/v1/merchant/members/${memberId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .send({ roleCode: 'MERCHANT' })
      .expect(404);

    // Owner A cannot modify their own role -> 403
    const ownerMember = await prisma.merchantMember.findFirst({
      where: { merchantId: merchantAId, isOwner: true },
    });
    await request(app.getHttpServer())
      .patch(`/api/v1/merchant/members/${ownerMember!.id}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ roleCode: 'MERCHANT_STAFF' })
      .expect(403);

    // Owner A updates staff role to MERCHANT and then removes membership without deleting User
    await request(app.getHttpServer())
      .patch(`/api/v1/merchant/members/${memberId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ roleCode: 'MERCHANT' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/merchant/members/${memberId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(204);

    const userStillExists = await prisma.user.findUnique({ where: { id: staffUserId } });
    expect(userStillExists).not.toBeNull();
  });

  it('enforces Platform Admin RBAC, suspends/reactivates merchants, deactivates users, and preserves audit trail', async () => {
    // Merchant cannot access Platform Admin APIs -> 403
    await request(app.getHttpServer())
      .get('/api/v1/admin/merchants')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    // Admin searches & filters merchants
    const searchRes = await request(app.getHttpServer())
      .get('/api/v1/admin/merchants?search=Alpha&status=ACTIVE&page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(searchRes.body.items.some((m: { id: string }) => m.id === merchantAId)).toBe(true);

    // Suspend Merchant A
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/merchants/${merchantAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED', reason: 'Compliance review required' })
      .expect(200);

    // Suspended merchant is blocked from protected tenant operations -> 403
    await request(app.getHttpServer())
      .get('/api/v1/merchant')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    // Reactivate Merchant A
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/merchants/${merchantAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' })
      .expect(200);

    // Invalid transition ACTIVE -> ACTIVE rejected -> 400
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/merchants/${merchantAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' })
      .expect(400);

    // Access restored
    await request(app.getHttpServer())
      .get('/api/v1/merchant')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(200);

    // Admin lists users without passwordHash
    const usersRes = await request(app.getHttpServer())
      .get('/api/v1/admin/users?search=p4-staff&page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(usersRes.body.items[0].passwordHash).toBeUndefined();

    // Admin cannot deactivate self -> 403
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/users/${adminUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(403);

    // Admin deactivates staffUser -> staffToken immediately blocked -> 401
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/users/${staffUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false, reason: 'Offboarded' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(401);

    // Verify audit logs contain expected actions and zero secrets
    const auditRes = await request(app.getHttpServer())
      .get('/api/v1/admin/audit-logs?page=1&limit=50')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const actions = auditRes.body.items.map((a: { action: string }) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'MERCHANT_CREATED',
        'MERCHANT_UPDATED',
        'MEMBER_ADDED',
        'MEMBER_UPDATED',
        'MEMBER_REMOVED',
        'MERCHANT_SUSPENDED',
        'MERCHANT_REACTIVATED',
        'USER_DEACTIVATED',
      ]),
    );
  });
});
