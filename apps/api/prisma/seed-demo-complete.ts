import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DEMO_MERCHANT_ID = 'cb1b7f6a-11fe-4d56-9667-1e17ec200f0f';
const DEMO_USER_ID = '92c01a9c-6064-467d-8639-0e4f44b28020';

async function main() {
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Set ALLOW_DEMO_SEED=true to run seed-demo-complete.ts');
  }

  // 1. Stores (Sales Channels)
  const stores = [
    { id: '33333333-3333-4333-8333-333333333301', name: 'متجر سلة التجريبي', platform: 'SALLA', storeUrl: 'https://demo-salla.shahnati.sa' },
    { id: '33333333-3333-4333-8333-333333333302', name: 'متجر زد التجريبي', platform: 'ZID', storeUrl: 'https://demo-zid.shahnati.sa' },
  ];
  for (const s of stores) {
    await prisma.store.upsert({
      where: { id: s.id },
      update: { name: s.name },
      create: {
        id: s.id,
        merchantId: DEMO_MERCHANT_ID,
        name: s.name,
        platform: s.platform as never,
        storeUrl: s.storeUrl,
      },
    });
  }

  // 2. Automation Rules
  const rules = [
    { id: '44444444-4444-4444-8444-444444444401', name: 'تعيين الناقل الأسرع لطلبات الرياض', triggerType: 'ORDER_CREATED', isActive: true },
    { id: '44444444-4444-4444-8444-444444444402', name: 'تنبيه الشحنات الثقيلة (> 10 كجم)', triggerType: 'HIGH_WEIGHT', isActive: false },
  ];
  for (const r of rules) {
    await prisma.automationRule.upsert({
      where: { id: r.id },
      update: { name: r.name, isActive: r.isActive },
      create: {
        id: r.id,
        merchantId: DEMO_MERCHANT_ID,
        name: r.name,
        triggerType: r.triggerType,
        isActive: r.isActive,
      },
    });
  }

  // 3. Customer & Orders
  const customer = await prisma.customer.upsert({
    where: { id: '66666666-6666-4666-8666-666666666601' },
    update: {},
    create: {
      id: '66666666-6666-4666-8666-666666666601',
      merchantId: DEMO_MERCHANT_ID,
      name: 'سارة القحطاني (عميل تجريبي)',
      phone: '+966500000200',
      email: 'demo-customer@shahnati.sa',
      city: 'الرياض',
      address: 'طريق الملك فهد',
    },
  });

  const orders = [
    { num: 'ORD-DEMO-1001', status: 'PENDING', total: 320 },
    { num: 'ORD-DEMO-1002', status: 'CONFIRMED', total: 498 },
    { num: 'ORD-DEMO-1003', status: 'CONFIRMED', total: 249 },
    { num: 'ORD-DEMO-1004', status: 'CANCELLED', total: 640 },
  ];
  for (const o of orders) {
    await prisma.order.upsert({
      where: { merchantId_orderNumber: { merchantId: DEMO_MERCHANT_ID, orderNumber: o.num } },
      update: { status: o.status as never },
      create: {
        merchantId: DEMO_MERCHANT_ID,
        customerId: customer.id,
        orderNumber: o.num,
        status: o.status as never,
        source: 'MANUAL',
        subtotal: o.total,
        totalAmount: o.total,
        currency: 'SAR',
      },
    });
  }

  // 4. Notifications
  const notifs = [
    { id: '55555555-5555-4555-8555-555555555501', title: 'مرحباً بك في بيئة العرض التجريبية', body: 'تم تجهيز متجر رسالة التجريبي بالبيانات المرتبطة.' },
    { id: '55555555-5555-4555-8555-555555555502', title: 'تنبيه مخزون منخفض (Demo)', body: 'بعض المنتجات التجريبية وصلت للحد الأدنى.' },
  ];
  for (const n of notifs) {
    await prisma.notification.upsert({
      where: { id: n.id },
      update: { titleAr: n.title, bodyAr: n.body },
      create: {
        id: n.id,
        merchantId: DEMO_MERCHANT_ID,
        userId: DEMO_USER_ID,
        type: 'SHIPMENT_DELIVERED' as never,
        titleAr: n.title,
        titleEn: 'Demo Notification',
        bodyAr: n.body,
        bodyEn: 'Demo workspace notification.',
      },
    });
  }

  // 5. Warehouses, Products, Inventory, Boxes, Tickets for shahnati-demo-store
  const wh = await prisma.warehouse.upsert({
    where: { merchantId_code: { merchantId: DEMO_MERCHANT_ID, code: 'DEMO-WH1' } },
    update: {},
    create: {
      merchantId: DEMO_MERCHANT_ID,
      code: 'DEMO-WH1',
      name: 'مستودع الرياض التجريبي',
      city: 'الرياض',
      addressLine1: 'حي العليا',
      contactName: 'أحمد التجريبي',
      contactPhone: '+966500000100',
      isDefault: true,
    },
  });

  const prod = await prisma.product.upsert({
    where: { merchantId_sku: { merchantId: DEMO_MERCHANT_ID, sku: 'DEMO-SKU-01' } },
    update: {},
    create: {
      merchantId: DEMO_MERCHANT_ID,
      sku: 'DEMO-SKU-01',
      name: 'عطر العود التجريبي',
      weightKg: 0.45,
      price: 320,
    },
  });

  await prisma.inventoryItem.upsert({
    where: { warehouseId_productId: { warehouseId: wh.id, productId: prod.id } },
    update: { quantity: 25 },
    create: {
      merchantId: DEMO_MERCHANT_ID,
      warehouseId: wh.id,
      productId: prod.id,
      quantity: 25,
      lowStockThreshold: 5,
    },
  });

  await prisma.box.upsert({
    where: { merchantId_code: { merchantId: DEMO_MERCHANT_ID, code: 'DEMO-BOX-M' } },
    update: {},
    create: {
      merchantId: DEMO_MERCHANT_ID,
      code: 'DEMO-BOX-M',
      name: 'صندوق قياسي (Demo)',
      lengthCm: 35,
      widthCm: 25,
      heightCm: 15,
      maxWeightKg: 5,
      isDefault: true,
    },
  });

  await prisma.supportTicket.upsert({
    where: { merchantId_ticketNumber: { merchantId: DEMO_MERCHANT_ID, ticketNumber: 'TKT-DEMO-01' } },
    update: {},
    create: {
      merchantId: DEMO_MERCHANT_ID,
      createdByUserId: DEMO_USER_ID,
      ticketNumber: 'TKT-DEMO-01',
      subject: 'تذكرة دعم تجريبية',
      status: 'OPEN',
      priority: 'MEDIUM',
      description: 'تذكرة تجريبية مخصصة لحساب العرض.',
    },
  });

  console.log('seed-demo-complete finished for merchant:', DEMO_MERCHANT_ID);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
