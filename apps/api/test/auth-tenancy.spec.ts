import { randomUUID } from 'node:crypto';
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

interface MemUser {
  id: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  fullName: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

interface MemMerchant {
  id: string;
  name: string;
  slug: string;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  createdAt: Date;
}

interface MemRole {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  permissions: string[];
}

interface MemMember {
  id: string;
  merchantId: string;
  userId: string;
  roleId: string;
  isOwner: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
}

interface MemSession {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  graceExpiresAt: Date | null;
  replacedBySessionId: string | null;
  userAgent: string | null;
  ipAddress: string | null;
}

function createInMemoryPrisma() {
  const users: MemUser[] = [];
  const merchants: MemMerchant[] = [];
  const members: MemMember[] = [];
  const sessions: MemSession[] = [];
  const userRoles: Array<{ userId: string; roleId: string }> = [];

  const roles: MemRole[] = [
    {
      id: randomUUID(),
      code: 'SUPER_ADMIN',
      nameAr: 'مدير النظام',
      nameEn: 'Super Admin',
      permissions: ['tenant:read', 'tenant:members:read', 'admin:platform:manage'],
    },
    {
      id: randomUUID(),
      code: 'MERCHANT',
      nameAr: 'تاجر',
      nameEn: 'Merchant',
      permissions: ['tenant:read', 'tenant:members:read', 'tenant:members:manage'],
    },
    {
      id: randomUUID(),
      code: 'MERCHANT_STAFF',
      nameAr: 'موظف',
      nameEn: 'Merchant Staff',
      permissions: ['tenant:read'],
    },
  ];

  const expandRole = (role: MemRole) => ({
    ...role,
    rolePermissions: role.permissions.map((code) => ({ permission: { code } })),
  });

  const db = {
    roles,
    users,
    merchants,
    members,
    sessions,
    userRoles,
    $transaction: async <T>(arg: ((tx: unknown) => Promise<T>) | Array<Promise<unknown>>): Promise<T> => {
      if (typeof arg === 'function') {
        return arg(db as unknown);
      }
      return (await Promise.all(arg)) as unknown as T;
    },
    user: {
      findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
        const u = users.find((x) => (where.id ? x.id === where.id : x.email === where.email));
        if (!u) return null;
        return {
          ...u,
          userRoles: userRoles
            .filter((ur) => ur.userId === u.id)
            .map((ur) => ({ role: expandRole(roles.find((r) => r.id === ur.roleId)!) })),
          memberships: members
            .filter((m) => m.userId === u.id && m.status === 'ACTIVE')
            .map((m) => {
              const merchant = merchants.find((mc) => mc.id === m.merchantId)!;
              const role = roles.find((r) => r.id === m.roleId)!;
              return { ...m, merchant, role: expandRole(role) };
            })
            .filter((m) => m.merchant.status === 'ACTIVE'),
        };
      },
      create: async ({ data }: { data: Omit<MemUser, 'id' | 'lastLoginAt' | 'createdAt'> }) => {
        const created: MemUser = { ...data, id: randomUUID(), lastLoginAt: null, createdAt: new Date() };
        users.push(created);
        return created;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MemUser> }) => {
        const u = users.find((x) => x.id === where.id)!;
        Object.assign(u, data);
        return u;
      },
    },
    merchant: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        merchants.find((m) => m.id === where.id) ?? null,
      create: async ({ data }: { data: { name: string; slug: string; status: 'ACTIVE' } }) => {
        const created: MemMerchant = { ...data, id: randomUUID(), createdAt: new Date() };
        merchants.push(created);
        return created;
      },
    },
    role: {
      findUnique: async ({ where }: { where: { code: string } }) =>
        roles.find((r) => r.code === where.code) ?? null,
    },
    merchantMember: {
      create: async ({ data }: { data: Omit<MemMember, 'id'> }) => {
        const created: MemMember = { ...data, id: randomUUID() };
        members.push(created);
        return created;
      },
      findMany: async ({ where }: { where: { userId?: string; merchantId?: string } }) => {
        return members
          .filter((m) => {
            if (where.userId && m.userId !== where.userId) return false;
            if (where.merchantId && m.merchantId !== where.merchantId) return false;
            return m.status === 'ACTIVE';
          })
          .map((m) => {
            const merchant = merchants.find((mc) => mc.id === m.merchantId)!;
            const role = roles.find((r) => r.id === m.roleId)!;
            const user = users.find((u) => u.id === m.userId)!;
            return { ...m, merchant, role: expandRole(role), user };
          })
          .filter((m) => m.merchant.status === 'ACTIVE');
      },
    },
    auditLog: {
      create: async () => ({}),
    },
    refreshSession: {
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const s = sessions.find((x) => x.tokenHash === where.tokenHash);
        if (!s) return null;
        const u = users.find((x) => x.id === s.userId)!;
        return { ...s, user: { id: u.id, isActive: u.isActive } };
      },
      create: async ({ data }: { data: Omit<MemSession, 'id' | 'revokedAt' | 'graceExpiresAt' | 'replacedBySessionId'> }) => {
        const created: MemSession = {
          ...data,
          id: randomUUID(),
          revokedAt: null,
          graceExpiresAt: null,
          replacedBySessionId: null,
        };
        sessions.push(created);
        return created;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MemSession> }) => {
        const s = sessions.find((x) => x.id === where.id)!;
        Object.assign(s, data);
        return s;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id?: string; familyId?: string; userId?: string; revokedAt?: null };
        data: Partial<MemSession>;
      }) => {
        let count = 0;
        for (const s of sessions) {
          if (where.id && s.id !== where.id) continue;
          if (where.familyId && s.familyId !== where.familyId) continue;
          if (where.userId && s.userId !== where.userId) continue;
          if (where.revokedAt === null && s.revokedAt !== null) continue;
          Object.assign(s, data);
          count++;
        }
        return { count };
      },
    },
  };

  return db;
}

describe('Phase 3: Auth, Session Security, RBAC & Multi-Tenancy Isolation', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createInMemoryPrisma>;

  beforeAll(async () => {
    prisma = createInMemoryPrisma();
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
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers & logs in users with Argon2 hash, enforces weak password validation, and isolates Tenant A vs Tenant B', async () => {
    // Reject weak password
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'weak@shahnati.sa',
        password: '123',
        fullName: 'Weak User',
        merchantName: 'Weak Store',
      })
      .expect(400);

    // Register Merchant A
    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'merchant-a@shahnati.sa',
        password: 'StrongPassword#2026',
        fullName: 'Merchant A',
        merchantName: 'Alpha Logistics',
      })
      .expect(201);

    const userA = prisma.users.find((u) => u.email === 'merchant-a@shahnati.sa')!;
    expect(userA.passwordHash).toMatch(/^\$argon2id\$/);
    expect(userA.passwordHash).not.toContain('StrongPassword#2026');

    const tokenA = regA.body.accessToken as string;
    const merchantAId = regA.body.user.memberships[0].merchantId as string;

    // Register Merchant B
    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'merchant-b@shahnati.sa',
        password: 'StrongPassword#2026',
        fullName: 'Merchant B',
        merchantName: 'Beta Express',
      })
      .expect(201);

    const tokenB = regB.body.accessToken as string;
    const merchantBId = regB.body.user.memberships[0].merchantId as string;

    // Unauthenticated route blocked
    await request(app.getHttpServer()).get('/api/v1/tenants/current').expect(401);

    // Merchant A accesses own tenant
    const tenantARes = await request(app.getHttpServer())
      .get('/api/v1/tenants/current')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(tenantARes.body.id).toBe(merchantAId);
    expect(tenantARes.body.name).toBe('Alpha Logistics');

    // Merchant A tries to forge X-Merchant-Id of Merchant B -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/v1/tenants/current')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Merchant-Id', merchantBId)
      .expect(403);

    // Merchant B accesses own tenant
    const tenantBRes = await request(app.getHttpServer())
      .get('/api/v1/tenants/current')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(tenantBRes.body.id).toBe(merchantBId);
  });

  it('rotates refresh tokens, handles concurrent grace period safely, and revokes family on reuse outside grace', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'merchant-a@shahnati.sa', password: 'StrongPassword#2026' })
      .expect(200);

    const rt1 = loginRes.body.refreshToken as string;

    // First refresh succeeds
    const ref1 = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(200);

    const rt2 = ref1.body.refreshToken as string;
    expect(rt2).not.toBe(rt1);

    // Concurrent duplicate refresh within grace window returns 409 WITHOUT revoking rt2's family
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(409);

    // rt2 still works because family was NOT revoked
    const ref2 = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt2 })
      .expect(200);

    const rt3 = ref2.body.refreshToken as string;

    // Simulate grace period expiry on rt1, then reuse rt1 -> triggers family revocation!
    for (const s of prisma.sessions) {
      if (s.revokedAt) {
        s.graceExpiresAt = new Date(Date.now() - 1000);
      }
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(401);

    // rt3 in the same family must now also be revoked!
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt3 })
      .expect(401);
  });

  it('enforces RBAC between MERCHANT, MERCHANT_STAFF, and SUPER_ADMIN, plus logout & disabled accounts', async () => {
    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'merchant-a@shahnati.sa', password: 'StrongPassword#2026' })
      .expect(200);

    const tokenA = loginA.body.accessToken as string;
    const rtA = loginA.body.refreshToken as string;

    // MERCHANT can read tenant members, but CANNOT access platform-check
    await request(app.getHttpServer())
      .get('/api/v1/tenants/members')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/tenants/platform-check')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    // Register a staff user and downgrade their membership role to MERCHANT_STAFF
    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'staff@shahnati.sa',
        password: 'StaffPassword#2026',
        fullName: 'Staff User',
        merchantName: 'Staff Temp Store',
      })
      .expect(201);

    const staffRole = prisma.roles.find((r) => r.code === 'MERCHANT_STAFF')!;
    const staffUser = prisma.users.find((u) => u.email === 'staff@shahnati.sa')!;
    const staffMembership = prisma.members.find((m) => m.userId === staffUser.id)!;
    staffMembership.roleId = staffRole.id;

    // MERCHANT_STAFF lacks tenant:members:read -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/v1/tenants/members')
      .set('Authorization', `Bearer ${regStaff.body.accessToken}`)
      .expect(403);

    // Logout revokes refresh token
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({ refreshToken: rtA })
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rtA })
      .expect(401);

    // Disabled user cannot access protected routes even with existing JWT
    staffUser.isActive = false;
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${regStaff.body.accessToken}`)
      .expect(401);
  });
});
