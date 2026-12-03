import { PrismaClient, RoleScope } from '@prisma/client';
import { PERMISSIONS, ROLE_DEFINITIONS } from '../src/modules/auth/rbac-definitions';

const prisma = new PrismaClient();

const PERMISSIONS = [
  // Tenant permissions
  { code: 'tenant:read', module: 'tenant', description: 'Read current merchant profile' },
  { code: 'tenant:update', module: 'tenant', description: 'Update current merchant profile' },
  { code: 'tenant:members:read', module: 'tenant', description: 'Read merchant members' },
  { code: 'tenant:members:create', module: 'tenant', description: 'Add merchant members' },
  { code: 'tenant:members:update', module: 'tenant', description: 'Update merchant member roles/status' },
  { code: 'tenant:members:delete', module: 'tenant', description: 'Remove merchant members' },
  { code: 'shipments:read', module: 'shipments', description: 'Read tenant shipments' },
  { code: 'shipments:create', module: 'shipments', description: 'Create tenant shipments' },
  { code: 'shipments:book', module: 'shipments', description: 'Book shipments with carriers' },
  { code: 'shipments:cancel', module: 'shipments', description: 'Cancel shipments' },
  { code: 'shipments:label', module: 'shipments', description: 'Generate and download shipment labels' },
  { code: 'tracking:read', module: 'tracking', description: 'Read shipment tracking timeline and sync status' },
  { code: 'tracking:sync', module: 'tracking', description: 'Trigger shipment tracking synchronization' },
  { code: 'returns:read', module: 'returns', description: 'Read merchant return requests' },
  { code: 'returns:create', module: 'returns', description: 'Create return requests' },
  { code: 'returns:manage', module: 'returns', description: 'Approve, reject, cancel, receive, and inspect returns' },
  { code: 'returns:label', module: 'returns', description: 'Generate and download return labels' },
  { code: 'stores:read', module: 'stores', description: 'Read merchant stores' },
  { code: 'stores:create', module: 'stores', description: 'Create merchant stores' },
  { code: 'stores:update', module: 'stores', description: 'Update merchant stores and credentials' },
  { code: 'stores:delete', module: 'stores', description: 'Disable/delete merchant stores' },
  { code: 'orders:read', module: 'orders', description: 'Read tenant orders' },
  { code: 'orders:create', module: 'orders', description: 'Create tenant orders' },
  { code: 'orders:update', module: 'orders', description: 'Update tenant orders' },
  { code: 'orders:cancel', module: 'orders', description: 'Cancel tenant orders' },
  { code: 'orders:import', module: 'orders', description: 'Import orders via CSV/XLSX' },
  { code: 'carriers:read', module: 'carriers', description: 'View available shipping carriers' },
  { code: 'carriers:accounts:read', module: 'carriers', description: 'View merchant carrier accounts' },
  { code: 'carriers:accounts:create', module: 'carriers', description: 'Create merchant carrier accounts' },
  { code: 'carriers:accounts:update', module: 'carriers', description: 'Update merchant carrier accounts' },
  { code: 'carriers:accounts:delete', module: 'carriers', description: 'Disable/delete merchant carrier accounts' },
  { code: 'carriers:accounts:test', module: 'carriers', description: 'Test carrier account connection' },
  { code: 'rates:quote', module: 'rates', description: 'Calculate and compare shipping quotes' },
  { code: 'rates:read', module: 'rates', description: 'Read rate cards, zones, and quotes' },
  { code: 'rates:manage', module: 'rates', description: 'Manage merchant rate cards and pricing config' },
  { code: 'zones:read', module: 'rates', description: 'Read shipping zones' },
  { code: 'zones:manage', module: 'rates', description: 'Manage platform shipping zones' },
  { code: 'finance:read', module: 'finance', description: 'Read tenant wallet and ledger' },
  { code: 'finance:manage', module: 'finance', description: 'Top up wallet, record COD, and request settlements' },
  { code: 'admin:finance:read', module: 'admin', description: 'Read platform ledger, COD, and reconciliation' },
  { code: 'admin:finance:manage', module: 'admin', description: 'Approve settlements, post reversals, and record remittances' },
  { code: 'subscriptions:read', module: 'subscriptions', description: 'View plans, merchant subscription, and invoices' },
  { code: 'subscriptions:manage', module: 'subscriptions', description: 'Subscribe, change plan, and cancel subscription' },
  { code: 'notifications:read', module: 'notifications', description: 'Read in-app notifications and preferences' },
  { code: 'notifications:manage', module: 'notifications', description: 'Update read status and notification preferences' },
  { code: 'admin:subscriptions:read', module: 'admin', description: 'View all platform plans, subscriptions, and invoices' },
  { code: 'admin:subscriptions:manage', module: 'admin', description: 'Manage plans, activate/suspend subscriptions, and record manual payments' },
  // Platform admin permissions
  { code: 'admin:platform:read', module: 'admin', description: 'Platform administration read access' },
  { code: 'admin:platform:manage', module: 'admin', description: 'Platform administration write access' },
  { code: 'admin:merchants:read', module: 'admin', description: 'View all platform merchants' },
  { code: 'admin:merchants:manage', module: 'admin', description: 'Suspend and reactivate merchants' },
  { code: 'admin:users:read', module: 'admin', description: 'View all platform users' },
  { code: 'admin:users:manage', module: 'admin', description: 'Activate and deactivate users' },
  { code: 'admin:audit:read', module: 'admin', description: 'View platform audit logs' },
  { code: 'analytics:read', module: 'analytics', description: 'Read merchant analytics dashboard' },
  { code: 'reports:read', module: 'analytics', description: 'Read merchant reports' },
  { code: 'reports:export', module: 'analytics', description: 'Export merchant reports to CSV/XLSX/PDF' },
  { code: 'admin:analytics:read', module: 'admin', description: 'Read platform-wide analytics' },
  { code: 'admin:reports:manage', module: 'admin', description: 'Read and export platform-wide admin reports' },
];

const ROLES: Array<{
  code: string;
  nameAr: string;
  nameEn: string;
  scope: RoleScope;
  permissions: string[];
}> = [
  {
    code: 'SUPER_ADMIN',
    nameAr: 'مدير النظام العام',
    nameEn: 'Super Admin',
    scope: RoleScope.PLATFORM,
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ADMIN',
    nameAr: 'مدير المنصة',
    nameEn: 'Admin',
    scope: RoleScope.PLATFORM,
    permissions: [
      'admin:platform:read',
      'admin:platform:manage',
      'admin:merchants:read',
      'admin:merchants:manage',
      'admin:users:read',
      'admin:users:manage',
      'admin:audit:read',
      'admin:analytics:read',
      'admin:reports:manage',
    ],
  },
  {
    code: 'MERCHANT',
    nameAr: 'صاحب متجر / تاجر',
    nameEn: 'Merchant Owner',
    scope: RoleScope.TENANT,
    permissions: [
      'tenant:read',
      'tenant:update',
      'tenant:members:read',
      'tenant:members:create',
      'tenant:members:update',
      'tenant:members:delete',
      'stores:read',
      'stores:create',
      'stores:update',
      'stores:delete',
      'shipments:read',
      'shipments:create',
      'shipments:book',
      'shipments:cancel',
      'shipments:label',
      'tracking:read',
      'tracking:sync',
      'returns:read',
      'returns:create',
      'returns:manage',
      'returns:label',
      'orders:read',
      'orders:create',
      'orders:update',
      'orders:cancel',
      'orders:import',
      'carriers:read',
      'carriers:accounts:read',
      'carriers:accounts:create',
      'carriers:accounts:update',
      'carriers:accounts:delete',
      'carriers:accounts:test',
      'rates:quote',
      'rates:read',
      'rates:manage',
      'zones:read',
      'finance:read',
      'finance:manage',
      'subscriptions:read',
      'subscriptions:manage',
      'notifications:read',
      'notifications:manage',
      'analytics:read',
      'reports:read',
      'reports:export',
    ],
  },
  {
    code: 'MERCHANT_STAFF',
    nameAr: 'موظف متجر',
    nameEn: 'Merchant Staff',
    scope: RoleScope.TENANT,
    permissions: [
      'tenant:read',
      'stores:read',
      'carriers:read',
      'carriers:accounts:read',
      'rates:quote',
      'rates:read',
      'zones:read',
      'shipments:read',
      'shipments:create',
      'shipments:book',
      'shipments:cancel',
      'shipments:label',
      'tracking:read',
      'tracking:sync',
      'returns:read',
      'returns:create',
      'returns:manage',
      'returns:label',
      'orders:read',
      'orders:create',
    ],
  },
];

async function main(): Promise<void> {
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  for (const roleDef of ROLES) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { nameAr: roleDef.nameAr, nameEn: roleDef.nameEn, scope: roleDef.scope },
      create: {
        code: roleDef.code,
        nameAr: roleDef.nameAr,
        nameEn: roleDef.nameEn,
        scope: roleDef.scope,
      },
    });

    for (const permCode of roleDef.permissions) {
      const perm = await prisma.permission.findUnique({ where: { code: permCode } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  const demoCarriers = [
    {
      code: 'DEMO_CARRIER_A',
      nameAr: 'ناقل تجريبي A (سريع)',
      nameEn: 'Demo Carrier A (Express)',
      descriptionAr: 'مزود شحن تجريبي للمحاكاة السريعة داخل المدن الرئيسية مع دعم كامل للمرتجعات وCOD.',
      descriptionEn: 'Simulated express demo carrier with COD, returns, and webhook simulation.',
      adapterKey: 'DEMO_CARRIER_A',
      capability: {
        supportsCreateShipment: true,
        supportsCancelShipment: true,
        supportsTracking: true,
        supportsLabels: true,
        supportsReturns: true,
        supportsCod: true,
        supportsWebhooks: true,
        maxWeightKg: '30.000',
        supportedRegions: ['CENTRAL', 'WESTERN', 'EASTERN', 'NORTHERN', 'SOUTHERN'],
      },
    },
    {
      code: 'DEMO_CARRIER_B',
      nameAr: 'ناقل تجريبي B (قياسي)',
      nameEn: 'Demo Carrier B (Standard)',
      descriptionAr: 'مزود شحن تجريبي قياسي يدعم COD والبوالص والتتبع حتى 50 كجم.',
      descriptionEn: 'Simulated standard demo carrier supporting COD, labels, and tracking up to 50kg.',
      adapterKey: 'DEMO_CARRIER_B',
      capability: {
        supportsCreateShipment: true,
        supportsCancelShipment: true,
        supportsTracking: true,
        supportsLabels: true,
        supportsReturns: false,
        supportsCod: true,
        supportsWebhooks: false,
        maxWeightKg: '50.000',
        supportedRegions: ['CENTRAL', 'WESTERN', 'EASTERN'],
      },
    },
    {
      code: 'DEMO_CARRIER_C',
      nameAr: 'ناقل تجريبي C (اقتصادي)',
      nameEn: 'Demo Carrier C (Economy)',
      descriptionAr: 'مزود شحن تجريبي اقتصادي للشحنات مسبقة الدفع فقط حتى 25 كجم.',
      descriptionEn: 'Simulated economy demo carrier for prepaid shipments only up to 25kg.',
      adapterKey: 'DEMO_CARRIER_C',
      capability: {
        supportsCreateShipment: true,
        supportsCancelShipment: false,
        supportsTracking: true,
        supportsLabels: true,
        supportsReturns: false,
        supportsCod: false,
        supportsWebhooks: false,
        maxWeightKg: '25.000',
        supportedRegions: ['CENTRAL', 'WESTERN'],
      },
    },
  ];

  for (const dc of demoCarriers) {
    const carrier = await prisma.carrier.upsert({
      where: { code: dc.code },
      update: {
        nameAr: dc.nameAr,
        nameEn: dc.nameEn,
        descriptionAr: dc.descriptionAr,
        descriptionEn: dc.descriptionEn,
        environment: 'DEMO',
        isDemo: true,
        status: 'ACTIVE',
        adapterKey: dc.adapterKey,
      },
      create: {
        code: dc.code,
        nameAr: dc.nameAr,
        nameEn: dc.nameEn,
        descriptionAr: dc.descriptionAr,
        descriptionEn: dc.descriptionEn,
        environment: 'DEMO',
        isDemo: true,
        status: 'ACTIVE',
        adapterKey: dc.adapterKey,
      },
    });

    await prisma.carrierCapability.upsert({
      where: { carrierId: carrier.id },
      update: dc.capability,
      create: {
        carrierId: carrier.id,
        ...dc.capability,
      },
    });
  }

  // Seed Saudi Shipping Zones
  const zones = [
    {
      code: 'CENTRAL',
      nameAr: 'المنطقة الوسطى',
      nameEn: 'Central Region',
      cities: ['الرياض', 'Riyadh', 'الخرج', 'Al Kharj', 'بريدة', 'Buraidah', 'عنيزة', 'Unaizah'],
      isRemote: false,
    },
    {
      code: 'WESTERN',
      nameAr: 'المنطقة الغربية',
      nameEn: 'Western Region',
      cities: ['جدة', 'Jeddah', 'مكة', 'Makkah', 'المدينة', 'Madinah', 'الطائف', 'Taif'],
      isRemote: false,
    },
    {
      code: 'EASTERN',
      nameAr: 'المنطقة الشرقية',
      nameEn: 'Eastern Region',
      cities: ['الدمام', 'Dammam', 'الخبر', 'Khobar', 'الظهران', 'Dhahran', 'الجبيل', 'Jubail'],
      isRemote: false,
    },
    {
      code: 'NORTHERN',
      nameAr: 'المنطقة الشمالية (نائية)',
      nameEn: 'Northern Region (Remote)',
      cities: ['تبوك', 'Tabuk', 'عرعر', 'Arar', 'سكاكا', 'Sakaka', 'حائل', 'Hail'],
      isRemote: true,
    },
    {
      code: 'SOUTHERN',
      nameAr: 'المنطقة الجنوبية (نائية)',
      nameEn: 'Southern Region (Remote)',
      cities: ['أبها', 'Abha', 'خميس مشيط', 'Khamis Mushait', 'نجران', 'Najran', 'جازان', 'Jazan'],
      isRemote: true,
    },
  ];

  for (const z of zones) {
    await prisma.shippingZone.upsert({
      where: { code: z.code },
      update: { nameAr: z.nameAr, nameEn: z.nameEn, cities: z.cities, isRemote: z.isRemote },
      create: z,
    });
  }

  // Seed Shipping Services for Demo Carriers
  const carrierA = await prisma.carrier.findUnique({ where: { code: 'DEMO_CARRIER_A' } });
  const carrierB = await prisma.carrier.findUnique({ where: { code: 'DEMO_CARRIER_B' } });
  const carrierC = await prisma.carrier.findUnique({ where: { code: 'DEMO_CARRIER_C' } });

  const serviceDefs = [
    ...(carrierA
      ? [
          {
            carrierId: carrierA.id,
            code: 'DEMO_A_EXPRESS',
            nameAr: 'توصيل سريع تجريبي A',
            nameEn: 'Demo A Express',
            deliveryType: 'EXPRESS' as const,
            volumetricDivisor: 5000,
            minChargeableWeightKg: '0.500',
            estimatedDaysMin: 1,
            estimatedDaysMax: 2,
          },
        ]
      : []),
    ...(carrierB
      ? [
          {
            carrierId: carrierB.id,
            code: 'DEMO_B_STANDARD',
            nameAr: 'توصيل قياسي تجريبي B',
            nameEn: 'Demo B Standard',
            deliveryType: 'STANDARD' as const,
            volumetricDivisor: 6000,
            minChargeableWeightKg: '1.000',
            estimatedDaysMin: 2,
            estimatedDaysMax: 4,
          },
        ]
      : []),
    ...(carrierC
      ? [
          {
            carrierId: carrierC.id,
            code: 'DEMO_C_ECONOMY',
            nameAr: 'توصيل اقتصادي تجريبي C',
            nameEn: 'Demo C Economy',
            deliveryType: 'ECONOMY' as const,
            volumetricDivisor: 5000,
            minChargeableWeightKg: '0.500',
            estimatedDaysMin: 4,
            estimatedDaysMax: 6,
          },
        ]
      : []),
  ];

  for (const svc of serviceDefs) {
    await prisma.shippingService.upsert({
      where: { carrierId_code: { carrierId: svc.carrierId, code: svc.code } },
      update: svc,
      create: svc,
    });
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
