import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import Decimal from 'decimal.js';
import request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { AuditModule } from '../src/modules/audit/audit.module';
import { AuthModule } from '../src/modules/auth/auth.module';
import { CarriersModule } from '../src/modules/carriers/carriers.module';
import { FinanceModule } from '../src/modules/finance/finance.module';
import { LedgerService } from '../src/modules/finance/ledger.service';
import { WalletService } from '../src/modules/finance/wallet.service';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { RatesModule } from '../src/modules/rates/rates.module';
import { ReturnsModule } from '../src/modules/returns/returns.module';
import { ShipmentsModule } from '../src/modules/shipments/shipments.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageModule } from '../src/storage/storage.module';

const describeIfDb = process.env.DATABASE_URL ? describe : describe.skip;

describeIfDb('Phase 10: Double-Entry Ledger, COD, Wallet & Settlements PostgreSQL Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ledgerService: LedgerService;
  let walletService: WalletService;

  let adminToken: string;
  let merchantAToken: string;
  let merchantAId: string;
  let merchantAUserId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let storeAId: string;
  let demoCarrierAId: string;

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
        OrdersModule,
        CarriersModule,
        RatesModule,
        ShipmentsModule,
        ReturnsModule,
        FinanceModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = moduleRef.get(PrismaService);
    ledgerService = moduleRef.get(LedgerService);
    walletService = moduleRef.get(WalletService);

    await prisma.settlementItem.deleteMany();
    await prisma.settlement.deleteMany();
    await prisma.returnRefund.deleteMany();
    await prisma.codRemittanceItem.deleteMany();
    await prisma.codRemittance.deleteMany();
    await prisma.codCollection.deleteMany();
    await prisma.shipmentFinancialRecord.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE ledger_postings, journal_entries RESTART IDENTITY CASCADE`,
    );
    await prisma.ledgerAccount.deleteMany();
    await prisma.returnStatusHistory.deleteMany();
    await prisma.returnLabel.deleteMany();
    await prisma.returnItem.deleteMany();
    await prisma.returnRequest.deleteMany();
    await prisma.trackingSyncJob.deleteMany();
    await prisma.trackingEvent.deleteMany();
    await prisma.carrierWebhookEvent.deleteMany();
    await prisma.shipmentStatusHistory.deleteMany();
    await prisma.shipmentOperation.deleteMany();
    await prisma.shipmentLabel.deleteMany();
    await prisma.shipmentItem.deleteMany();
    await prisma.shipment.deleteMany();
    await prisma.shippingQuoteItem.deleteMany();
    await prisma.shippingQuote.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.store.deleteMany();
    await prisma.carrierSyncLog.deleteMany();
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
        email: 'p10-merchant-a@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant A',
        merchantName: 'Finance Store A',
      })
      .expect(201);
    merchantAToken = regA.body.accessToken as string;
    merchantAId = regA.body.user.memberships[0].merchantId as string;
    merchantAUserId = regA.body.user.id as string;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p10-merchant-b@shahnati.sa',
        password: 'MerchantPass#2026',
        fullName: 'Merchant B',
        merchantName: 'Finance Store B',
      })
      .expect(201);
    merchantBToken = regB.body.accessToken as string;
    merchantBId = regB.body.user.memberships[0].merchantId as string;

    const regAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'p10-admin@shahnati.sa',
        password: 'AdminPass#2026',
        fullName: 'Platform Admin',
        merchantName: 'Admin Org',
      })
      .expect(201);
    const adminUserId = regAdmin.body.user.id as string;
    const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
    await prisma.userRole.create({
      data: { userId: adminUserId, roleId: superAdminRole.id },
    });
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'p10-admin@shahnati.sa', password: 'AdminPass#2026' })
      .expect(200);
    adminToken = adminLogin.body.accessToken as string;

    storeAId = (
      await prisma.store.create({
        data: { merchantId: merchantAId, name: 'Store A', platform: 'MANUAL', status: 'ACTIVE' },
      })
    ).id;

    demoCarrierAId = (
      await prisma.carrier.findFirstOrThrow({
        where: { code: 'DEMO_CARRIER_A', status: 'ACTIVE' },
      })
    ).id;
  });

  afterAll(async () => {
    await prisma.settlementItem.deleteMany();
    await prisma.settlement.deleteMany();
    await prisma.returnRefund.deleteMany();
    await prisma.codRemittanceItem.deleteMany();
    await prisma.codRemittance.deleteMany();
    await prisma.codCollection.deleteMany();
    await prisma.shipmentFinancialRecord.deleteMany();
    await prisma.walletTransaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE ledger_postings, journal_entries RESTART IDENTITY CASCADE`,
    );
    await prisma.ledgerAccount.deleteMany();
    await app.close();
  });

  it('enforces PostgreSQL DEFERRABLE balance trigger, immutability triggers (UPDATE/DELETE), and Reversal Entries via direct SQL', async () => {
    const globals = await ledgerService.ensureGlobalAccounts();
    const prov = await ledgerService.ensureMerchantProvisioned(merchantAId);

    // 1. Direct SQL unbalanced journal entry MUST fail at COMMIT
    const badEntryId = randomUUID();
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          INSERT INTO journal_entries (id, entry_number, tenant_scope_key, merchant_id, reference_type, reference_id, idempotency_key, currency, description)
          VALUES (${badEntryId}::uuid, ${`JE-BAD-${Date.now()}`}, ${`MERCHANT:${merchantAId}`}, ${merchantAId}::uuid, 'ADJUSTMENT', 'test', ${`bad-${badEntryId}`}, 'SAR', 'Unbalanced test')
        `;
        await tx.$executeRaw`
          INSERT INTO ledger_postings (id, journal_entry_id, account_id, direction, amount, currency)
          VALUES (${randomUUID()}::uuid, ${badEntryId}::uuid, ${globals['PLATFORM_BANK_CLEARING:GLOBAL']!}::uuid, 'DEBIT', 100.00, 'SAR'),
                 (${randomUUID()}::uuid, ${badEntryId}::uuid, ${prov.walletLiabilityAccountId}::uuid, 'CREDIT', 90.00, 'SAR')
        `;
      }),
    ).rejects.toThrow(/Unbalanced journal entry/);

    // 2. Valid top-up creates balanced entry
    const topup = await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p10-topup-sql-test')
      .send({ amount: '50.00', description: 'SQL immutability test' })
      .expect(201);

    const entryId = topup.body.journalEntryId as string;

    // 3. Direct SQL UPDATE on journal_entries & ledger_postings MUST fail
    await expect(
      prisma.$executeRaw`UPDATE journal_entries SET description = 'Tampered' WHERE id = ${entryId}::uuid`,
    ).rejects.toThrow(/immutable/);

    await expect(
      prisma.$executeRaw`UPDATE ledger_postings SET amount = 9999.00 WHERE journal_entry_id = ${entryId}::uuid`,
    ).rejects.toThrow(/immutable/);

    // 4. Direct SQL DELETE on journal_entries & ledger_postings MUST fail
    await expect(
      prisma.$executeRaw`DELETE FROM ledger_postings WHERE journal_entry_id = ${entryId}::uuid`,
    ).rejects.toThrow(/immutable/);

    await expect(
      prisma.$executeRaw`DELETE FROM journal_entries WHERE id = ${entryId}::uuid`,
    ).rejects.toThrow(/immutable/);

    // 5. Reversal Entry succeeds once, original stays intact, second reversal fails (409)
    const rev = await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/ledger/entries/${entryId}/reverse`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Correcting test entry' })
      .expect(201);
    expect(rev.body.reversesEntryId).toBe(entryId);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/ledger/entries/${entryId}/reverse`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Double reversal attempt' })
      .expect(409);

    // Reverse back so wallet ledger matches wallet projection for reconciliation
    await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/ledger/entries/${rev.body.id}/reverse`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Restore test entry' })
      .expect(201);
  });

  it('prevents direct SQL INSERT of new LedgerPostings into an already-posted JournalEntry (and under concurrency)', async () => {
    const globals = await ledgerService.ensureGlobalAccounts();
    const prov = await ledgerService.ensureMerchantProvisioned(merchantAId);

    // 1. Create and commit a balanced JournalEntry
    const topup = await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p10-insert-immutability-1')
      .send({ amount: '25.00', description: 'Insert immutability test' })
      .expect(201);

    const postedEntryId = topup.body.journalEntryId as string;

    // 2. Read all LedgerPostings of the posted entry
    const postingsBefore = await prisma.ledgerPosting.findMany({
      where: { journalEntryId: postedEntryId },
      orderBy: { direction: 'asc' },
    });
    expect(postingsBefore).toHaveLength(2);

    // 3 & 4. Direct SQL INSERT (single or balanced pair) into posted JournalEntry MUST be rejected
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          INSERT INTO ledger_postings (id, journal_entry_id, account_id, direction, amount, currency)
          VALUES (${randomUUID()}::uuid, ${postedEntryId}::uuid, ${globals['PLATFORM_BANK_CLEARING:GLOBAL']!}::uuid, 'DEBIT', 10.00, 'SAR'),
                 (${randomUUID()}::uuid, ${postedEntryId}::uuid, ${prov.walletLiabilityAccountId}::uuid, 'CREDIT', 10.00, 'SAR')
        `;
      }),
    ).rejects.toThrow(/already posted and immutable/);

    // Concurrent direct SQL INSERT attempts also fail
    const concurrentInserts = await Promise.allSettled([
      prisma.$executeRaw`
        INSERT INTO ledger_postings (id, journal_entry_id, account_id, direction, amount, currency)
        VALUES (${randomUUID()}::uuid, ${postedEntryId}::uuid, ${globals['PLATFORM_BANK_CLEARING:GLOBAL']!}::uuid, 'DEBIT', 5.00, 'SAR')
      `,
      prisma.$executeRaw`
        INSERT INTO ledger_postings (id, journal_entry_id, account_id, direction, amount, currency)
        VALUES (${randomUUID()}::uuid, ${postedEntryId}::uuid, ${prov.walletLiabilityAccountId}::uuid, 'CREDIT', 5.00, 'SAR')
      `,
    ]);
    expect(concurrentInserts.every((r) => r.status === 'rejected')).toBe(true);

    // 5. Original entry and postings remain completely unchanged
    const postingsAfter = await prisma.ledgerPosting.findMany({
      where: { journalEntryId: postedEntryId },
      orderBy: { direction: 'asc' },
    });
    expect(postingsAfter).toHaveLength(2);
    expect(postingsAfter.map((p) => p.id)).toEqual(postingsBefore.map((p) => p.id));

    // 6. Creating & posting a new JournalEntry continues to work normally
    const nextTopup = await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p10-insert-immutability-2')
      .send({ amount: '15.00', description: 'New entry still works' })
      .expect(201);
    expect(nextTopup.body.journalEntryId).toBeTruthy();

    // 7. Reversal Entry continues to work normally
    const rev = await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/ledger/entries/${nextTopup.body.journalEntryId}/reverse`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Reversal still works' })
      .expect(201);
    expect(rev.body.reversesEntryId).toBe(nextTopup.body.journalEntryId);

    // Restore balance for reconciliation
    await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/ledger/entries/${rev.body.id}/reverse`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Restore for reconciliation' })
      .expect(201);
  });

  it('prevents concurrent double-debit on Wallet via SELECT ... FOR UPDATE and verifies Decimal precision', async () => {
    // Merchant B starts with 0.00, top up 100.00 SAR (with 0.1 + 0.2 decimal check)
    const sum = new Decimal('0.1').plus('0.2').toFixed(2);
    expect(sum).toBe('0.30');

    await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .set('Idempotency-Key', 'p10-b-topup-100')
      .send({ amount: '100.00' })
      .expect(201);

    // Concurrent debits of 60.00 SAR each -> 1 succeeds (40.00 left), 1 fails (422 INSUFFICIENT_BALANCE)
    const [d1, d2] = await Promise.allSettled([
      prisma.$transaction((tx) =>
        walletService.debitAvailableAtomic(
          merchantBId,
          '60.00',
          'p10-b-debit-1',
          'Concurrent debit 1',
          merchantAUserId,
          tx,
        ),
      ),
      prisma.$transaction((tx) =>
        walletService.debitAvailableAtomic(
          merchantBId,
          '60.00',
          'p10-b-debit-2',
          'Concurrent debit 2',
          merchantAUserId,
          tx,
        ),
      ),
    ]);

    const fulfilled = [d1, d2].filter((r) => r.status === 'fulfilled');
    const rejected = [d1, d2].filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const wB = await request(app.getHttpServer())
      .get('/api/v1/finance/wallet')
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(200);
    expect(wB.body.availableBalance).toBe('40');
  });

  it('runs full COD collection, partial & full remittance, shipment charging, return refund guards, settlements, RBAC, and reconciliation', async () => {
    // Top up Merchant A with 200.00 SAR (with idempotency replay check)
    await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p10-a-topup-200')
      .send({ amount: '200.00' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/finance/wallet/topup')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'p10-a-topup-200')
      .send({ amount: '200.00' })
      .expect(201);

    // Create & book a COD order + shipment
    const order = await prisma.order.create({
      data: {
        merchantId: merchantAId,
        storeId: storeAId,
        orderNumber: 'ORD-P10-COD-1',
        paymentMethod: 'COD',
        subtotal: 300,
        shippingAmount: 25,
        totalAmount: 300,
        currency: 'SAR',
        items: {
          create: [
            {
              sku: 'SKU-P10-1',
              name: 'منتج مالي',
              quantity: 2,
              unitPrice: 150,
              totalAmount: 300,
            },
          ],
        },
      },
    });

    const quoteRes = await request(app.getHttpServer())
      .post('/api/v1/rates/quote')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        originCity: 'الرياض',
        destinationCity: 'جدة',
        actualWeightKg: '2.0',
        lengthCm: '25',
        widthCm: '20',
        heightCm: '15',
        paymentMethod: 'COD',
        codAmount: '300.00',
      })
      .expect(201);

    const quote = (quoteRes.body.quotes as Array<{ id: string; carrierCode: string }>).find(
      (q) => q.carrierCode === 'DEMO_CARRIER_A',
    )!;

    const shipRes = await request(app.getHttpServer())
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        orderId: order.id,
        shippingQuoteId: quote.id,
        pickupAddress: { contactName: 'أحمد المرسل', phone: '+966500000001', city: 'الرياض', street: 'شارع العليا' },
        deliveryAddress: { contactName: 'بدر المستلم', phone: '+966500000002', city: 'جدة', street: 'شارع التحلية' },
      })
      .expect(201);

    const shipmentId = shipRes.body.id as string;
    const shipmentItemId = shipRes.body.items[0].id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/shipments/${shipmentId}/book`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);

    // Charge shipment to Merchant A wallet (server computes quoteEstimate, actualCarrierCost, platformRevenue, vatLiability)
    const chargeRes = await request(app.getHttpServer())
      .post('/api/v1/finance/shipments/charge')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ shipmentId })
      .expect(201);
    expect(Number(chargeRes.body.merchantCharge)).toBeGreaterThan(0);

    // Record verified COD collection (300.00 SAR) + reject duplicate
    const codRes = await request(app.getHttpServer())
      .post('/api/v1/finance/cod/collect')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        shipmentId,
        collectedAmount: '300.00',
        proofReference: 'PROOF-DEMO-300',
        source: 'DEMO',
      })
      .expect(201);
    expect(codRes.body.status).toBe('COLLECTED');

    await request(app.getHttpServer())
      .post('/api/v1/finance/cod/collect')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .set('Idempotency-Key', 'different-key')
      .send({
        shipmentId,
        collectedAmount: '300.00',
        proofReference: 'PROOF-DUP',
        source: 'DEMO',
      })
      .expect(409);

    // Partial COD Remittance (100.00 of 300.00) -> PARTIALLY_REMITTED
    const rem1 = await request(app.getHttpServer())
      .post('/api/v1/admin/finance/cod/remittances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        carrierId: demoCarrierAId,
        remittanceReference: 'REM-PART-1',
        items: [{ codCollectionId: codRes.body.id, amount: '100.00' }],
      })
      .expect(201);
    expect(rem1.body.totalAmount).toBe('100');

    // Attempt over-remittance (250.00 when only 200.00 left) -> 409
    await request(app.getHttpServer())
      .post('/api/v1/admin/finance/cod/remittances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        carrierId: demoCarrierAId,
        remittanceReference: 'REM-OVER-FAIL',
        items: [{ codCollectionId: codRes.body.id, amount: '250.00' }],
      })
      .expect(409);

    // Remaining remittance (200.00) -> REMITTED
    await request(app.getHttpServer())
      .post('/api/v1/admin/finance/cod/remittances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        carrierId: demoCarrierAId,
        remittanceReference: 'REM-FINAL-2',
        items: [{ codCollectionId: codRes.body.id, amount: '200.00' }],
      })
      .expect(201);

    // Return financial impact: cannot refund when REQUESTED, only after INSPECTED; cannot exceed merchantCharge
    const ret = await request(app.getHttpServer())
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        shipmentId,
        reason: 'Defective item',
        items: [{ shipmentItemId, quantity: 1 }],
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/finance/returns/refund')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ returnRequestId: ret.body.id })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/returns/${ret.body.id}/approve`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/returns/${ret.body.id}/receive`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/returns/${ret.body.id}/inspect`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ inspectionNotes: 'Verified' })
      .expect(201);

    // Refund exceeding merchantCharge -> 400
    await request(app.getHttpServer())
      .post('/api/v1/finance/returns/refund')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ returnRequestId: ret.body.id, refundAmount: '9999.00' })
      .expect(400);

    // Valid refund
    await request(app.getHttpServer())
      .post('/api/v1/finance/returns/refund')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ returnRequestId: ret.body.id, refundAmount: '10.00' })
      .expect(201);

    // Duplicate refund -> 409
    await request(app.getHttpServer())
      .post('/api/v1/finance/returns/refund')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({ returnRequestId: ret.body.id, refundAmount: '10.00' })
      .expect(409);

    // Settlement creation, duplicate transaction exclusion, RBAC, approval & payment
    const stl = await request(app.getHttpServer())
      .post('/api/v1/finance/settlements')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        periodStart: new Date(Date.now() - 3600_000).toISOString(),
        periodEnd: new Date(Date.now() + 60_000).toISOString(),
      })
      .expect(201);
    expect(stl.body.status).toBe('PENDING_APPROVAL');

    // Second settlement for same period finds 0 unsettled transactions -> 400
    await request(app.getHttpServer())
      .post('/api/v1/finance/settlements')
      .set('Authorization', `Bearer ${merchantAToken}`)
      .send({
        periodStart: new Date(Date.now() - 3600_000).toISOString(),
        periodEnd: new Date(Date.now() + 60_000).toISOString(),
      })
      .expect(400);

    // Merchant B cannot view Merchant A's settlement statement -> 404
    await request(app.getHttpServer())
      .get(`/api/v1/finance/settlements/${stl.body.id}/statement`)
      .set('Authorization', `Bearer ${merchantBToken}`)
      .expect(404);

    // Merchant A cannot access admin finance -> 403
    await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/settlements/${stl.body.id}/approve`)
      .set('Authorization', `Bearer ${merchantAToken}`)
      .expect(403);

    // Admin approves & pays settlement
    await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/settlements/${stl.body.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    const paid = await request(app.getHttpServer())
      .post(`/api/v1/admin/finance/settlements/${stl.body.id}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentReference: 'BANK-WIRE-2026-001' })
      .expect(201);
    expect(paid.body.status).toBe('PAID');

    // Reconciliation must show 0 discrepancies
    const recon = await request(app.getHttpServer())
      .get('/api/v1/admin/finance/reconciliation')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(recon.body.discrepancyCount).toBe(0);
  });
});
