import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { EncryptionService } from '../src/common/crypto/encryption.service';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { OrderImportService } from '../src/modules/orders/order-import.service';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { StoresModule } from '../src/modules/stores/stores.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 5: Stores, Credentials, Orders & CSV/XLSX Import PostgreSQL Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let encryption: EncryptionService;
  let importService: OrderImportService;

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
        StorageModule,
        AuditModule,
        AuthModule,
        StoresModule,
        OrdersModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    encryption = moduleRef.get(EncryptionService);
    importService = moduleRef.get(OrderImportService);

    await prisma.orderImportJob.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.customer.deleteMany();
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
        email: 'p5-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Riyadh Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p5-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Jeddah Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;

    // Add a MERCHANT_STAFF member to Merchant A
    const regStaff = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p5-staff@shahnati.sa',
        password: 'StaffPass#2026',
        fullName: 'Staff A',
        merchantName: 'Staff Temp',
      })
      .expect(201);
    staffToken = regStaff.body.accessToken as string;

    await request(app.getHttpServer())
      .post('/api/v1/merchant/members')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ email: 'p5-staff@shahnati.sa', roleCode: 'MERCHANT_STAFF' })
      .catch(() => undefined);

    // Attach staff directly if MerchantsModule wasn't imported in this test module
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

  it('manages stores, encrypts credentials with AES-256-GCM without exposing them, and prevents duplicate externalStoreId per merchant', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        name: 'Salla Main',
        platform: 'SALLA',
        externalStoreId: 'salla-1001',
        storeUrl: 'https://salla.sa/alpha',
      })
      .expect(201);

    const storeId = createRes.body.id as string;
    expect(createRes.body.encryptedCredentials).toBeUndefined();
    expect(createRes.body.hasCredentials).toBe(false);

    // Duplicate externalStoreId for same merchant + platform -> 409
    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        name: 'Salla Dup',
        platform: 'SALLA',
        externalStoreId: 'salla-1001',
      })
      .expect(409);

    // Merchant B CAN use the same externalStoreId in their own tenant
    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .send({
        name: 'Salla B',
        platform: 'SALLA',
        externalStoreId: 'salla-1001',
      })
      .expect(201);

    // Store encrypted credentials
    const credRes = await request(app.getHttpServer())
      .put(`/api/v1/stores/${storeId}/credentials`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ credentials: { accessToken: 'secret-salla-token-xyz' } })
      .expect(200);
    expect(credRes.body.hasCredentials).toBe(true);
    expect(credRes.body.encryptedCredentials).toBeUndefined();

    const dbStore = await prisma.store.findUnique({ where: { id: storeId } });
    expect(dbStore!.encryptedCredentials).toMatch(/^v1:/);
    expect(dbStore!.encryptedCredentials).not.toContain('secret-salla-token-xyz');
    expect(encryption.decryptJson(dbStore!.encryptedCredentials!)['accessToken']).toBe(
      'secret-salla-token-xyz',
    );

    // Test connection honestly returns NOT_CONNECTED (no fake Salla integration)
    const connRes = await request(app.getHttpServer())
      .post(`/api/v1/stores/${storeId}/test-connection`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);
    expect(connRes.body.status).toBe('NOT_CONNECTED');

    // Cross-tenant isolation: Merchant B cannot access or delete Merchant A's store
    await request(app.getHttpServer())
      .get(`/api/v1/stores/${storeId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // MERCHANT_STAFF cannot create or update stores -> 403
    await request(app.getHttpServer())
      .post('/api/v1/stores')
      .set('Authorization', `Bearer ${staffToken}`)
      .set('X-Merchant-Id', merchantAId)
      .send({ name: 'Staff Store', platform: 'MANUAL' })
      .expect(403);
  });

  it('creates orders with Decimal precision, idempotency, state transitions, cancellation, and tenant isolation', async () => {
    const orderRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-order-1')
      .send({
        orderNumber: 'ORD-1001',
        paymentMethod: 'COD',
        shippingAmount: '15.00',
        customer: { name: 'خالد العتيبي', phone: '+966501112233', city: 'الرياض' },
        items: [
          { name: 'منتج أ', quantity: 3, unitPrice: '0.10' },
          { name: 'منتج ب', quantity: 1, unitPrice: '0.20' },
        ],
      })
      .expect(201);

    // Exact Decimal math: (3 * 0.10) + 0.20 = 0.5 subtotal + 15.00 shipping = 15.5
    expect(orderRes.body.subtotal).toBe('0.5');
    expect(orderRes.body.totalAmount).toBe('15.5');
    const orderId = orderRes.body.id as string;

    // Idempotent retry returns the same order without duplicating
    const retryRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-order-1')
      .send({
        orderNumber: 'ORD-1001',
        paymentMethod: 'COD',
        customer: { name: 'خالد العتيبي', phone: '+966501112233' },
        items: [{ name: 'منتج أ', quantity: 1, unitPrice: '1.00' }],
      })
      .expect(201);
    expect(retryRes.body.id).toBe(orderId);

    // Duplicate orderNumber with different idempotency key -> 409
    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'idem-order-2')
      .send({
        orderNumber: 'ORD-1001',
        paymentMethod: 'PREPAID',
        customer: { name: 'خالد العتيبي', phone: '+966501112233' },
        items: [{ name: 'منتج ج', quantity: 1, unitPrice: '10.00' }],
      })
      .expect(409);

    // Status transitions: PENDING -> CONFIRMED -> READY_FOR_SHIPPING
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ status: 'READY_FOR_SHIPPING' })
      .expect(200);

    // Non-editable in READY_FOR_SHIPPING -> 400
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ customerNotes: 'Attempt edit' })
      .expect(400);

    // Invalid transition READY_FOR_SHIPPING -> PENDING -> 400
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ status: 'PENDING' })
      .expect(400);

    // Cross-tenant isolation: Merchant B cannot read or cancel Merchant A's order -> 404
    await request(app.getHttpServer())
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // Cancel order
    const cancelRes = await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ reason: 'Customer requested cancellation' })
      .expect(201);
    expect(cancelRes.body.status).toBe('CANCELLED');
  });

  it('imports CSV and XLSX orders idempotently, handles invalid rows, and prevents duplicate orders on job re-run', async () => {
    const csvContent = [
      'orderNumber,customerName,customerPhone,customerCity,paymentMethod,itemName,quantity,unitPrice',
      'CSV-101,سارة محمد,+966502223344,الرياض,PREPAID,عطر عود,2,150.00',
      'CSV-102,أحمد علي,+966503334455,جدة,INVALID_PAY,ساعة,1,200.00',
    ].join('\n');

    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/orders/imports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'import-csv-batch-1')
      .attach('file', Buffer.from(csvContent, 'utf8'), 'orders.csv')
      .expect(201);

    const jobId = uploadRes.body.id as string;

    // Duplicate upload with same Idempotency-Key returns same job
    const dupUploadRes = await request(app.getHttpServer())
      .post('/api/v1/orders/imports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'import-csv-batch-1')
      .attach('file', Buffer.from(csvContent, 'utf8'), 'orders.csv')
      .expect(201);
    expect(dupUploadRes.body.id).toBe(jobId);

    // Wait for background job completion
    let processed1 = await importService.getImportJob(jobId).catch(() => null);
    for (let i = 0; i < 20; i++) {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/orders/imports/${jobId}`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(200);
      processed1 = res.body;
      if (processed1?.status === 'COMPLETED' || processed1?.status === 'FAILED') break;
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(processed1!.status).toBe('COMPLETED');
    expect(processed1!.successCount).toBe(1);
    expect(processed1!.failedCount).toBe(1);
    expect(Array.isArray(processed1!.rowErrors)).toBe(true);

    // Re-running the same import job MUST skip CSV-101 without creating duplicates
    const processed2 = await importService.processImportJob(jobId, merchantAId);
    expect(processed2.successCount).toBe(0);
    expect(processed2.skippedCount).toBe(1);
    expect(processed2.failedCount).toBe(1);

    // Test XLSX import
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Orders');
    sheet.addRow([
      'orderNumber',
      'customerName',
      'customerPhone',
      'paymentMethod',
      'itemName',
      'quantity',
      'unitPrice',
    ]);
    sheet.addRow(['XLSX-201', 'نورة سعد', '+966504445566', 'COD', 'حقيبة', 1, '320.50']);
    const xlsxBuffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const xlsxUpload = await request(app.getHttpServer())
      .post('/api/v1/orders/imports')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'import-xlsx-batch-1')
      .attach('file', xlsxBuffer, 'orders.xlsx')
      .expect(201);

    const xlsxJobId = xlsxUpload.body.id as string;
    let xlsxProcessed: { status: string; successCount: number } | null = null;
    for (let i = 0; i < 20; i++) {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/orders/imports/${xlsxJobId}`)
        .set('Authorization', `Bearer ${merchantAToken}`)
        .expect(200);
      xlsxProcessed = res.body;
      if (xlsxProcessed?.status === 'COMPLETED' || xlsxProcessed?.status === 'FAILED') break;
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(xlsxProcessed!.status).toBe('COMPLETED');
    expect(xlsxProcessed!.successCount).toBe(1);

    // Cross-tenant isolation: Merchant B cannot read Merchant A's import job
    await request(app.getHttpServer())
      .get(`/api/v1/orders/imports/${jobId}`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);
  });
});
