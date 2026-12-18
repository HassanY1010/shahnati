import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const isDryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === 'true';

interface MemberMapping {
  email: string;
  merchantId: string | undefined;
  roleCode: 'MERCHANT' | 'MERCHANT_STAFF';
  isOwner: boolean;
  envKey: string;
}

/**
 * Idempotent RBAC repair script for SHAHNATI.
 * - Links platform admin accounts to SUPER_ADMIN in user_roles.
 * - Links merchant/staff accounts ONLY when an explicit, verified merchantId is provided.
 * - Supports --dry-run (or DRY_RUN=true) to preview changes without writing to the database.
 * - Never guesses merchant ownership, never overwrites existing roles/memberships.
 */
async function main() {
  console.log(`Mode: ${isDryRun ? 'DRY_RUN (read-only)' : 'APPLY'}`);

  const [superAdminRole, merchantRole, staffRole] = await Promise.all([
    prisma.role.findUnique({ where: { code: 'SUPER_ADMIN' } }),
    prisma.role.findUnique({ where: { code: 'MERCHANT' } }),
    prisma.role.findUnique({ where: { code: 'MERCHANT_STAFF' } }),
  ]);

  if (!superAdminRole || !merchantRole || !staffRole) {
    throw new Error('Required roles (SUPER_ADMIN, MERCHANT, MERCHANT_STAFF) are missing.');
  }

  // 1. Link platform admin accounts in user_roles
  const superAdminEmails = ['admin@shahnati.sa', 'superadmin@shahnati.sa'];
  for (const email of superAdminEmails) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.log(`[SKIP] User not found: ${email}`);
      continue;
    }

    const existing = await prisma.userRole.findFirst({
      where: { userId: user.id, roleId: superAdminRole.id },
    });

    if (existing) {
      console.log(`[OK] ${email} already linked to SUPER_ADMIN`);
    } else if (isDryRun) {
      console.log(`[DRY-RUN] Would link ${email} -> SUPER_ADMIN`);
    } else {
      await prisma.userRole.create({
        data: { userId: user.id, roleId: superAdminRole.id },
      });
      console.log(`[FIXED] Linked ${email} -> SUPER_ADMIN`);
    }
  }

  // 2. Link merchant & staff accounts using explicit merchantId env vars
  const demoMerchantId = process.env.DEMO_MERCHANT_ID?.trim();
  const mappings: MemberMapping[] = [
    {
      email: 'merchant@shahnati.sa',
      merchantId: demoMerchantId,
      roleCode: 'MERCHANT',
      isOwner: true,
      envKey: 'DEMO_MERCHANT_ID',
    },
    {
      email: 'staff@shahnati.sa',
      merchantId: demoMerchantId,
      roleCode: 'MERCHANT_STAFF',
      isOwner: false,
      envKey: 'DEMO_MERCHANT_ID',
    },
    {
      email: 'hassan@gmail.com',
      merchantId: process.env.HASSAN_PRIMARY_MERCHANT_ID?.trim(),
      roleCode: 'MERCHANT',
      isOwner: true,
      envKey: 'HASSAN_PRIMARY_MERCHANT_ID',
    },
    {
      email: 'hassanmohammedbarafah836@gmail.com',
      merchantId: process.env.HASSAN_ALT_MERCHANT_ID?.trim(),
      roleCode: 'MERCHANT',
      isOwner: true,
      envKey: 'HASSAN_ALT_MERCHANT_ID',
    },
  ];

  const roleMap = {
    MERCHANT: merchantRole.id,
    MERCHANT_STAFF: staffRole.id,
  };

  for (const item of mappings) {
    if (!item.merchantId) {
      console.log(`[SKIP] ${item.email}: ${item.envKey} not provided`);
      continue;
    }

    const [user, merchant] = await Promise.all([
      prisma.user.findUnique({ where: { email: item.email } }),
      prisma.merchant.findUnique({ where: { id: item.merchantId } }),
    ]);

    if (!user) {
      console.log(`[SKIP] User not found: ${item.email}`);
      continue;
    }
    if (!merchant) {
      console.log(`[SKIP] Merchant not found for ${item.email}: ${item.merchantId}`);
      continue;
    }

    const existing = await prisma.merchantMember.findFirst({
      where: { userId: user.id, merchantId: merchant.id },
    });

    if (existing) {
      console.log(`[OK] ${item.email} already linked to merchant ${merchant.id} (${merchant.slug})`);
    } else if (isDryRun) {
      console.log(
        `[DRY-RUN] Would link ${item.email} -> ${merchant.id} (${merchant.slug}) as ${item.roleCode}`,
      );
    } else {
      await prisma.merchantMember.create({
        data: {
          userId: user.id,
          merchantId: merchant.id,
          roleId: roleMap[item.roleCode],
          isOwner: item.isOwner,
          status: 'ACTIVE',
        },
      });
      console.log(
        `[FIXED] Linked ${item.email} -> ${merchant.id} (${merchant.slug}) as ${item.roleCode}`,
      );
    }
  }
}

main()
  .catch((err) => {
    console.error('RBAC repair failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
