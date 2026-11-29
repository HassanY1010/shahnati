import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { Readable } from 'node:stream';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ImportJobStatus, OrderSource, PaymentMethod, type Prisma } from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import { parse as parseCsv } from 'csv-parse';
import ExcelJS from 'exceljs';
import Redis from 'ioredis';
import { requireTenantContext } from '../../common/context/tenant-context';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';
import { AuditService } from '../audit/audit.module';
import { OrdersService } from './orders.service';

export const ORDER_IMPORT_QUEUE_NAME = 'shahnati-order-imports';
const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

interface OrderImportJobPayload {
  importJobId: string;
  merchantId: string;
  actorUserId: string;
}

interface ParsedImportRow {
  rowNumber: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerCity?: string;
  customerAddress?: string;
  paymentMethod: string;
  itemName: string;
  quantity: number;
  unitPrice: string;
  shippingAmount?: string;
}

@Injectable()
export class OrderImportService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderImportService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private redisConn: Redis | null = null;
  private importQueue: Queue<OrderImportJobPayload> | null = null;
  private importWorker: Worker<OrderImportJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    private readonly ordersService: OrdersService,
    private readonly auditService: AuditService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
    this.isProd = configService.get('NODE_ENV', { infer: true }) === 'production';
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) return;
    try {
      this.redisConn = new Redis(this.redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
      });
      this.redisConn.on('error', (err) => {
        this.logger.warn(`OrderImport Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.importQueue = new Queue<OrderImportJobPayload>(ORDER_IMPORT_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.importWorker = new Worker<OrderImportJobPayload>(
        ORDER_IMPORT_QUEUE_NAME,
        async (job: Job<OrderImportJobPayload>) => {
          await this.processImportJob(job.data.importJobId, job.data.merchantId);
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `OrderImport BullMQ worker disabled (Redis unavailable): ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.importWorker?.close();
    await this.importQueue?.close();
    this.redisConn?.disconnect();
  }

  async enqueueImport(params: {
    file: Express.Multer.File;
    storeId?: string;
    idempotencyKey?: string;
  }) {
    const tenant = requireTenantContext();
    const { file, storeId } = params;

    if (this.isProd) {
      if (!this.importQueue) {
        throw new ServiceUnavailableException(
          'Order import queue (Redis/BullMQ) is not configured or unavailable in production.',
        );
      }
      if (this.storage.getStatus() !== 'up') {
        throw new ServiceUnavailableException(
          'Private object storage (Supabase Storage) is not configured in production.',
        );
      }
    }

    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('Import file is required and cannot be empty');
    }
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      throw new BadRequestException('Import file exceeds 5MB limit');
    }

    const ext = extname(file.originalname).toLowerCase();
    if (ext !== '.csv' && ext !== '.xlsx') {
      throw new BadRequestException('Only .csv and .xlsx files are supported');
    }
    const fileType = ext === '.csv' ? 'CSV' : 'XLSX';

    const effectiveKey = params.idempotencyKey?.trim() || randomUUID();
    const existing = await this.prisma.orderImportJob.findUnique({
      where: {
        merchantId_idempotencyKey: {
          merchantId: tenant.merchantId,
          idempotencyKey: effectiveKey,
        },
      },
    });
    if (existing) {
      return existing;
    }

    if (storeId) {
      const store = await this.prisma.store.findFirst({
        where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
        select: { id: true },
      });
      if (!store) {
        throw new NotFoundException('Store not found for this merchant');
      }
    }

    const jobId = randomUUID();
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `merchants/${tenant.merchantId}/imports/${jobId}-${safeName}`;

    await this.storage.uploadPrivateFile(storagePath, file.buffer, file.mimetype);

    const jobRecord = await this.prisma.orderImportJob.create({
      data: {
        id: jobId,
        merchantId: tenant.merchantId,
        actorUserId: tenant.userId,
        storeId: storeId ?? null,
        fileName: safeName,
        fileType,
        fileSizeBytes: file.size,
        storagePath,
        idempotencyKey: effectiveKey,
        status: ImportJobStatus.QUEUED,
      },
    });

    await this.auditService.record({
      actorUserId: tenant.userId,
      merchantId: tenant.merchantId,
      action: 'ORDER_IMPORT_QUEUED',
      entityType: 'OrderImportJob',
      entityId: jobRecord.id,
      metadata: { fileName: safeName, fileType },
    });

    if (this.importQueue) {
      await this.importQueue.add(
        'import-orders',
        {
          importJobId: jobRecord.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
        },
        {
          jobId: jobRecord.id,
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
      );
    } else if (!this.isProd) {
      // Non-production fallback when Redis is not configured
      setImmediate(() => {
        void this.processImportJob(jobRecord.id, tenant.merchantId);
      });
    } else {
      throw new ServiceUnavailableException(
        'Order import queue (Redis/BullMQ) is required in production.',
      );
    }

    return jobRecord;
  }

  async processImportJob(importJobId: string, expectedMerchantId: string) {
    const job = await this.prisma.orderImportJob.findFirst({
      where: { id: importJobId, merchantId: expectedMerchantId },
    });
    if (!job) {
      throw new NotFoundException('Import job not found for merchant');
    }

    await this.prisma.orderImportJob.update({
      where: { id: job.id },
      data: { status: ImportJobStatus.PROCESSING, startedAt: new Date() },
    });

    try {
      const buffer = await this.storage.downloadPrivateFile(job.storagePath);
      const rows =
        job.fileType === 'CSV'
          ? await this.parseCsvStream(buffer)
          : await this.parseXlsxBuffer(buffer);

      let successCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      const rowErrors: Array<{ row: number; orderNumber?: string; error: string }> = [];

      const source = job.fileType === 'CSV' ? OrderSource.CSV_IMPORT : OrderSource.XLSX_IMPORT;

      for (const row of rows) {
        try {
          if (!row.orderNumber || !row.customerName || !row.customerPhone || !row.itemName) {
            throw new Error('Missing required columns (orderNumber, customerName, customerPhone, itemName)');
          }

          const paymentMethod = row.paymentMethod?.toUpperCase();
          if (paymentMethod !== PaymentMethod.PREPAID && paymentMethod !== PaymentMethod.COD) {
            throw new Error(`Invalid paymentMethod "${row.paymentMethod}" (expected PREPAID or COD)`);
          }

          // Idempotent skip if orderNumber already exists for this merchant
          const existing = await this.prisma.order.findFirst({
            where: { merchantId: job.merchantId, orderNumber: row.orderNumber },
            select: { id: true },
          });
          if (existing) {
            skippedCount++;
            continue;
          }

          await this.ordersService.createOrderForMerchant({
            merchantId: job.merchantId,
            actorUserId: job.actorUserId,
            source,
            idempotencyKey: `import:${job.id}:${row.orderNumber}`,
            dto: {
              storeId: job.storeId ?? undefined,
              orderNumber: row.orderNumber,
              paymentMethod,
              shippingAmount: row.shippingAmount,
              customer: {
                name: row.customerName,
                phone: row.customerPhone,
                city: row.customerCity,
                address: row.customerAddress,
              },
              items: [
                {
                  name: row.itemName,
                  quantity: row.quantity,
                  unitPrice: row.unitPrice,
                },
              ],
            },
          });
          successCount++;
        } catch (err) {
          failedCount++;
          rowErrors.push({
            row: row.rowNumber,
            orderNumber: row.orderNumber || undefined,
            error: err instanceof Error ? err.message : 'Row validation failed',
          });
        }
      }

      return await this.prisma.orderImportJob.update({
        where: { id: job.id },
        data: {
          status: ImportJobStatus.COMPLETED,
          totalRows: rows.length,
          successCount,
          failedCount,
          skippedCount,
          rowErrors: rowErrors as Prisma.InputJsonValue,
          completedAt: new Date(),
        },
      });
    } catch (err) {
      return await this.prisma.orderImportJob.update({
        where: { id: job.id },
        data: {
          status: ImportJobStatus.FAILED,
          errorMessage: err instanceof Error ? err.message : 'Import processing failed',
          completedAt: new Date(),
        },
      });
    }
  }

  async listImportJobs() {
    const tenant = requireTenantContext();
    return this.prisma.orderImportJob.findMany({
      where: { merchantId: tenant.merchantId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  async getImportJob(jobId: string) {
    const tenant = requireTenantContext();
    const job = await this.prisma.orderImportJob.findFirst({
      where: { id: jobId, merchantId: tenant.merchantId },
    });
    if (!job) {
      throw new NotFoundException('Import job not found');
    }
    return job;
  }

  private parseCsvStream(buffer: Buffer): Promise<ParsedImportRow[]> {
    return new Promise((resolve, reject) => {
      const rows: ParsedImportRow[] = [];
      let rowNum = 1;
      const parser = parseCsv({
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      parser.on('data', (record: Record<string, string>) => {
        rowNum++;
        rows.push({
          rowNumber: rowNum,
          orderNumber: String(record['orderNumber'] ?? '').trim(),
          customerName: String(record['customerName'] ?? '').trim(),
          customerPhone: String(record['customerPhone'] ?? '').trim(),
          customerCity: record['customerCity']?.trim() || undefined,
          customerAddress: record['customerAddress']?.trim() || undefined,
          paymentMethod: String(record['paymentMethod'] ?? 'PREPAID').trim(),
          itemName: String(record['itemName'] ?? '').trim(),
          quantity: Number(record['quantity'] ?? 1),
          unitPrice: String(record['unitPrice'] ?? '0').trim(),
          shippingAmount: record['shippingAmount']?.trim() || undefined,
        });
      });
      parser.on('error', reject);
      parser.on('end', () => resolve(rows));

      Readable.from(buffer).pipe(parser);
    });
  }

  private async parseXlsxBuffer(buffer: Buffer): Promise<ParsedImportRow[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('XLSX file has no worksheets');
    }

    const headerRow = sheet.getRow(1);
    const headers: string[] = [];
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = String(cell.value ?? '').trim();
    });

    const rows: ParsedImportRow[] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const record: Record<string, string> = {};
      row.eachCell((cell, colNumber) => {
        const key = headers[colNumber];
        if (key) {
          record[key] = String(cell.value ?? '').trim();
        }
      });
      if (Object.keys(record).length === 0) return;

      rows.push({
        rowNumber,
        orderNumber: String(record['orderNumber'] ?? '').trim(),
        customerName: String(record['customerName'] ?? '').trim(),
        customerPhone: String(record['customerPhone'] ?? '').trim(),
        customerCity: record['customerCity']?.trim() || undefined,
        customerAddress: record['customerAddress']?.trim() || undefined,
        paymentMethod: String(record['paymentMethod'] ?? 'PREPAID').trim(),
        itemName: String(record['itemName'] ?? '').trim(),
        quantity: Number(record['quantity'] ?? 1),
        unitPrice: String(record['unitPrice'] ?? '0').trim(),
        shippingAmount: record['shippingAmount']?.trim() || undefined,
      });
    });

    return rows;
  }
}
