import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export function assertDemoSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error(
      'Demo seed blocked: set ALLOW_DEMO_SEED=true explicitly to run demo seeding.',
    );
  }
  const dbUrl = env.DATABASE_URL ?? '';
  if (!dbUrl) {
    throw new Error('Demo seed blocked: DATABASE_URL is not set.');
  }
  if (env.NODE_ENV === 'production' && env.ALLOW_DEMO_IN_PROD !== 'true') {
    throw new Error(
      'Demo seed blocked in production: set ALLOW_DEMO_IN_PROD=true only on isolated staging/demo DBs.',
    );
  }
}

const DEMO_MERCHANTS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'متجر الريادة (Demo)',
    slug: 'alriyadah-demo',
    cityPrefix: 'RUH',
    points: 2450,
    tier: 'GOLD',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    name: 'متجر النخبة (Demo)',
    slug: 'alnokhbah-demo',
    cityPrefix: 'JED',
    points: 890,
    tier: 'SILVER',
  },
];

const PRODUCT_TEMPLATES = [
  { sku: 'PRD-001', name: 'عطر العود الملكي 100مل', weightKg: 0.45, price: 320 },
  { sku: 'PRD-002', name: 'سماعة لاسلكية برو', weightKg: 0.25, price: 249 },
  { sku: 'PRD-003', name: 'ساعة ذكية رياضية', weightKg: 0.18, price: 410 },
  { sku: 'PRD-004', name: 'حقيبة ظهر جلدية', weightKg: 0.95, price: 185 },
  { sku: 'PRD-005', name: 'ماكينة قهوة محمولة', weightKg: 1.2, price: 295 },
  { sku: 'PRD-006', name: 'شاحن متنقل 20000mAh', weightKg: 0.42, price: 135 },
  { sku: 'PRD-007', name: 'مجموعة العناية بالبشرة', weightKg: 0.65, price: 210 },
  { sku: 'PRD-008', name: 'نظارة شمسية مستقطبة', weightKg: 0.15, price: 160 },
  { sku: 'PRD-009', name: 'مبخرة إلكترونية ذكية', weightKg: 0.35, price: 145 },
  { sku: 'PRD-010', name: 'طقم أواني ضيافة 6 قطع', weightKg: 2.4, price: 380 },
  { sku: 'PRD-011', name: 'مصباح مكتب LED', weightKg: 0.8, price: 115 },
  { sku: 'PRD-012', name: 'حامل جوال مغناطيسي', weightKg: 0.12, price: 59 },
  { sku: 'PRD-013', name: 'زيت أرغان طبيعي', weightKg: 0.3, price: 95 },
  { sku: 'PRD-014', name: 'سجادة صلاة فاخرة', weightKg: 0.75, price: 140 },
  { sku: 'PRD-015', name: 'ترمس حراري ستانلس', weightKg: 0.55, price: 89 },
];

export async function runDemoSeed(): Promise<{
  merchants: number;
  warehouses: number;
  products: number;
  inventoryItems: number;
  boxes: number;
  automationRules: number;
  tickets: number;
}> {
  assertDemoSeedAllowed();

  let warehousesCount = 0;
  let productsCount = 0;
  let inventoryCount = 0;
  let boxesCount = 0;
  let rulesCount = 0;
  let ticketsCount = 0;

  for (const m of DEMO_MERCHANTS) {
    const whData = [
      { code: `${m.cityPrefix}-WH1`, name: 'مستودع الرياض الرئيسي', city: 'الرياض', isDefault: true },
      { code: `${m.cityPrefix}-WH2`, name: 'مستودع جدة اللوجستي', city: 'جدة', isDefault: false },
      { code: `${m.cityPrefix}-WH3`, name: 'مستودع الدمام الشرقي', city: 'الدمام', isDefault: false },
    ];

    const warehouseIds: string[] = [];
    for (const w of whData) {
      const wh = await prisma.warehouse.upsert({
        where: { merchantId_code: { merchantId: m.id, code: w.code } },
        update: { name: w.name, city: w.city, isDefault: w.isDefault },
        create: {
          merchantId: m.id,
          code: w.code,
          name: w.name,
          city: w.city,
          addressLine1: `طريق الملك فهد - ${w.city}`,
          contactName: 'مسؤول المستودع التجريبي',
          contactPhone: '+966500000100',
          isDefault: w.isDefault,
        },
      });
      warehouseIds.push(wh.id);
      warehousesCount++;
    }

    for (let i = 0; i < PRODUCT_TEMPLATES.length; i++) {
      const p = PRODUCT_TEMPLATES[i]!;
      const prod = await prisma.product.upsert({
        where: { merchantId_sku: { merchantId: m.id, sku: p.sku } },
        update: { name: p.name, weightKg: p.weightKg, price: p.price },
        create: {
          merchantId: m.id,
          sku: p.sku,
          name: p.name,
          weightKg: p.weightKg,
          price: p.price,
        },
      });
      productsCount++;

      const qty = i === 0 ? 0 : i < 4 ? 3 : 20 + i * 3;
      await prisma.inventoryItem.upsert({
        where: {
          warehouseId_productId: {
            warehouseId: warehouseIds[i % warehouseIds.length]!,
            productId: prod.id,
          },
        },
        update: { quantity: qty },
        create: {
          merchantId: m.id,
          warehouseId: warehouseIds[i % warehouseIds.length]!,
          productId: prod.id,
          quantity: qty,
          lowStockThreshold: 5,
        },
      });
      inventoryCount++;
    }

    const boxTemplates = [
      { code: 'BOX-S', name: 'صندوق صغير', l: 20, w: 15, h: 10, max: 2, def: false },
      { code: 'BOX-M', name: 'صندوق متوسط', l: 35, w: 25, h: 15, max: 5, def: true },
      { code: 'BOX-L', name: 'صندوق كبير', l: 50, w: 40, h: 30, max: 15, def: false },
    ];
    for (const b of boxTemplates) {
      await prisma.box.upsert({
        where: { merchantId_code: { merchantId: m.id, code: b.code } },
        update: { name: b.name },
        create: {
          merchantId: m.id,
          code: b.code,
          name: b.name,
          lengthCm: b.l,
          widthCm: b.w,
          heightCm: b.h,
          maxWeightKg: b.max,
          isDefault: b.def,
        },
      });
      boxesCount++;
    }

    await prisma.loyaltyAccount.upsert({
      where: { merchantId: m.id },
      update: { pointsBalance: m.points, tier: m.tier },
      create: {
        merchantId: m.id,
        pointsBalance: m.points,
        tier: m.tier,
        lifetimeEarned: m.points + 500,
        lifetimeRedeemed: 500,
      },
    });

    const ticketTemplates = [
      { num: `TKT-${m.cityPrefix}-101`, subject: 'استفسار عن تسوية COD', status: 'OPEN', priority: 'HIGH' },
      { num: `TKT-${m.cityPrefix}-102`, subject: 'تحديث عنوان استلام الرياض', status: 'CLOSED', priority: 'MEDIUM' },
    ];
    for (const t of ticketTemplates) {
      await prisma.supportTicket.upsert({
        where: { merchantId_ticketNumber: { merchantId: m.id, ticketNumber: t.num } },
        update: { status: t.status },
        create: {
          merchantId: m.id,
          createdByUserId: m.id,
          ticketNumber: t.num,
          subject: t.subject,
          status: t.status,
          priority: t.priority,
          description: 'تذكرة تجريبية للمراجعة والتأكد من عمل النظام.',
        },
      });
      ticketsCount++;
    }

    rulesCount += 1;
  }

  return {
    merchants: DEMO_MERCHANTS.length,
    warehouses: warehousesCount,
    products: productsCount,
    inventoryItems: inventoryCount,
    boxes: boxesCount,
    automationRules: rulesCount,
    tickets: ticketsCount,
  };
}

if (require.main === module) {
  runDemoSeed()
    .then((res) => {
      console.log('Demo seed completed:', res);
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
