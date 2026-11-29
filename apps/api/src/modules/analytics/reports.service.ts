import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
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
import { ReportExportFormat, ReportJobStatus, ReportType, type Prisma } from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import ExcelJS from 'exceljs';
import Redis from 'ioredis';
import PDFDocument from 'pdfkit';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';
import { shapeArabicForPdf } from '../shipments/shipment-label.service';
import { resolveRiyadhDateRange } from './date-range.util';
import { type CreateReportExportDto, ReportQueryDto } from './dto/analytics.dto';

export const REPORTS_QUEUE_NAME = 'shahnati-reports';
const MAX_EXPORT_ROWS = 10_000;
const EXPORT_TTL_HOURS = 24;

interface ReportJobPayload {
  jobId: string;
  scope: 'MERCHANT' | 'PLATFORM';
  merchantId: string | null;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

@Injectable()
export class ReportsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReportsService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private readonly arabicFontPath: string | null;
  private redisConn: Redis | null = null;
  private reportQueue: Queue<ReportJobPayload> | null = null;
  private reportWorker: Worker<ReportJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
    this.isProd = configService.get('NODE_ENV', { infer: true }) === 'production';

    const candidate = join(process.cwd(), 'assets', 'fonts', 'arabic-label.ttf');
    const monorepoCandidate = join(process.cwd(), 'apps', 'api', 'assets', 'fonts', 'arabic-label.ttf');
    this.arabicFontPath = existsSync(candidate)
      ? candidate
      : existsSync(monorepoCandidate)
        ? monorepoCandidate
        : null;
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
        this.logger.warn(`Reports Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.reportQueue = new Queue<ReportJobPayload>(REPORTS_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.reportWorker = new Worker<ReportJobPayload>(
        REPORTS_QUEUE_NAME,
        async (job: Job<ReportJobPayload>) => {
          await this.processExportJob(job.data.jobId, job.data.scope, job.data.merchantId);
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `Reports BullMQ worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.reportWorker?.close();
    await this.reportQueue?.close();
    this.redisConn?.disconnect();
  }

  async queryReportData(
    scope: 'MERCHANT' | 'PLATFORM',
    merchantId: string | null,
    reportType: ReportType,
    query: ReportQueryDto,
    forExport = false,
  ): Promise<{ columns: string[]; rows: Array<Record<string, unknown>>; total: number }> {
    if (scope === 'MERCHANT' && !merchantId) {
      throw new BadRequestException('merchantId is required for merchant reports');
    }
    if (scope === 'MERCHANT' && reportType === ReportType.PLATFORM_OVERVIEW) {
      throw new BadRequestException('Merchant cannot access platform overview report');
    }

    const range = resolveRiyadhDateRange(query.preset, query.startDate, query.endDate);
    const dateFilter = { gte: range.startUtc, lte: range.endUtc };
    const skip = forExport ? 0 : (query.page - 1) * query.limit;
    const take = forExport ? MAX_EXPORT_ROWS : query.limit;
    const mWhere = scope === 'MERCHANT' ? { merchantId: merchantId! } : {};

    switch (reportType) {
      case ReportType.ORDERS: {
        const where: Prisma.OrderWhereInput = {
          ...mWhere,
          createdAt: dateFilter,
          ...(query.status ? { status: query.status as never } : {}),
        };
        const [items, total] = await Promise.all([
          this.prisma.order.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              orderNumber: true,
              status: true,
              paymentMethod: true,
              totalAmount: true,
              currency: true,
              createdAt: true,
            },
          }),
          this.prisma.order.count({ where }),
        ]);
        return {
          columns: ['orderNumber', 'status', 'paymentMethod', 'totalAmount', 'currency', 'createdAt'],
          rows: items.map((i) => ({
            orderNumber: i.orderNumber,
            status: i.status,
            paymentMethod: i.paymentMethod,
            totalAmount: i.totalAmount.toString(),
            currency: i.currency,
            createdAt: i.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.SHIPMENTS: {
        const where: Prisma.ShipmentWhereInput = {
          ...mWhere,
          createdAt: dateFilter,
          ...(query.status ? { shipmentStatus: query.status as never } : {}),
          ...(query.carrierId ? { carrierId: query.carrierId } : {}),
        };
        const [items, total] = await Promise.all([
          this.prisma.shipment.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              internalShipmentNumber: true,
              trackingNumber: true,
              shipmentStatus: true,
              paymentType: true,
              shippingCost: true,
              currency: true,
              carrier: { select: { code: true } },
              createdAt: true,
            },
          }),
          this.prisma.shipment.count({ where }),
        ]);
        return {
          columns: [
            'internalShipmentNumber',
            'trackingNumber',
            'carrierCode',
            'shipmentStatus',
            'paymentType',
            'shippingCost',
            'currency',
            'createdAt',
          ],
          rows: items.map((s) => ({
            internalShipmentNumber: s.internalShipmentNumber,
            trackingNumber: s.trackingNumber ?? '-',
            carrierCode: s.carrier.code,
            shipmentStatus: s.shipmentStatus,
            paymentType: s.paymentType,
            shippingCost: s.shippingCost.toString(),
            currency: s.currency,
            createdAt: s.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.CARRIER_PERFORMANCE: {
        const shipments = await this.prisma.shipment.findMany({
          where: {
            ...mWhere,
            createdAt: dateFilter,
            ...(query.carrierId ? { carrierId: query.carrierId } : {}),
          },
          select: {
            carrierId: true,
            shipmentStatus: true,
            shippingCost: true,
            carrier: { select: { code: true, nameEn: true } },
          },
        });
        const map = new Map<
          string,
          { carrierCode: string; carrierName: string; total: number; delivered: number; failed: number; totalCost: number }
        >();
        for (const s of shipments) {
          const entry = map.get(s.carrierId) ?? {
            carrierCode: s.carrier.code,
            carrierName: s.carrier.nameEn,
            total: 0,
            delivered: 0,
            failed: 0,
            totalCost: 0,
          };
          entry.total += 1;
          if (s.shipmentStatus === 'DELIVERED') entry.delivered += 1;
          if (s.shipmentStatus === 'DELIVERY_FAILED') entry.failed += 1;
          entry.totalCost += Number(s.shippingCost.toString());
          map.set(s.carrierId, entry);
        }
        const rows = Array.from(map.values()).map((r) => ({
          ...r,
          totalCost: r.totalCost.toFixed(2),
        }));
        return {
          columns: ['carrierCode', 'carrierName', 'total', 'delivered', 'failed', 'totalCost'],
          rows: rows.slice(skip, skip + take),
          total: rows.length,
        };
      }
      case ReportType.RETURNS: {
        const where: Prisma.ReturnRequestWhereInput = { ...mWhere, createdAt: dateFilter };
        const [items, total] = await Promise.all([
          this.prisma.returnRequest.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              returnNumber: true,
              status: true,
              reason: true,
              returnTrackingNumber: true,
              createdAt: true,
            },
          }),
          this.prisma.returnRequest.count({ where }),
        ]);
        return {
          columns: ['returnNumber', 'status', 'reason', 'returnTrackingNumber', 'createdAt'],
          rows: items.map((r) => ({
            returnNumber: r.returnNumber,
            status: r.status,
            reason: r.reason,
            returnTrackingNumber: r.returnTrackingNumber ?? '-',
            createdAt: r.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.COD: {
        const where: Prisma.CodCollectionWhereInput = { ...mWhere, createdAt: dateFilter };
        const [items, total] = await Promise.all([
          this.prisma.codCollection.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              shipmentId: true,
              status: true,
              expectedAmount: true,
              collectedAmount: true,
              remittedAmount: true,
              currency: true,
              createdAt: true,
            },
          }),
          this.prisma.codCollection.count({ where }),
        ]);
        return {
          columns: ['shipmentId', 'status', 'expectedAmount', 'collectedAmount', 'remittedAmount', 'currency', 'createdAt'],
          rows: items.map((c) => ({
            shipmentId: c.shipmentId,
            status: c.status,
            expectedAmount: c.expectedAmount.toString(),
            collectedAmount: c.collectedAmount?.toString() ?? '0.00',
            remittedAmount: c.remittedAmount.toString(),
            currency: c.currency,
            createdAt: c.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.FINANCIAL_TRANSACTIONS: {
        const where: Prisma.WalletTransactionWhereInput = { ...mWhere, createdAt: dateFilter };
        const [items, total] = await Promise.all([
          this.prisma.walletTransaction.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              type: true,
              direction: true,
              amount: true,
              balanceAfter: true,
              currency: true,
              description: true,
              createdAt: true,
            },
          }),
          this.prisma.walletTransaction.count({ where }),
        ]);
        return {
          columns: ['type', 'direction', 'amount', 'balanceAfter', 'currency', 'description', 'createdAt'],
          rows: items.map((t) => ({
            type: t.type,
            direction: t.direction,
            amount: t.amount.toString(),
            balanceAfter: t.balanceAfter.toString(),
            currency: t.currency,
            description: t.description,
            createdAt: t.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.INVOICES_PAYMENTS: {
        const where: Prisma.SubscriptionInvoiceWhereInput = { ...mWhere, createdAt: dateFilter };
        const [items, total] = await Promise.all([
          this.prisma.subscriptionInvoice.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              invoiceNumber: true,
              planCode: true,
              status: true,
              totalAmount: true,
              currency: true,
              paidAt: true,
              createdAt: true,
            },
          }),
          this.prisma.subscriptionInvoice.count({ where }),
        ]);
        return {
          columns: ['invoiceNumber', 'planCode', 'status', 'totalAmount', 'currency', 'paidAt', 'createdAt'],
          rows: items.map((inv) => ({
            invoiceNumber: inv.invoiceNumber,
            planCode: inv.planCode,
            status: inv.status,
            totalAmount: inv.totalAmount.toString(),
            currency: inv.currency,
            paidAt: inv.paidAt ? inv.paidAt.toISOString() : '-',
            createdAt: inv.createdAt.toISOString(),
          })),
          total,
        };
      }
      case ReportType.SUBSCRIPTIONS: {
        const where: Prisma.MerchantSubscriptionWhereInput = { ...mWhere, createdAt: dateFilter };
        const [items, total] = await Promise.all([
          this.prisma.merchantSubscription.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              status: true,
              billingCycle: true,
              currentPeriodStart: true,
              currentPeriodEnd: true,
              plan: { select: { code: true } },
            },
          }),
          this.prisma.merchantSubscription.count({ where }),
        ]);
        return {
          columns: ['planCode', 'status', 'billingCycle', 'currentPeriodStart', 'currentPeriodEnd'],
          rows: items.map((s) => ({
            planCode: s.plan.code,
            status: s.status,
            billingCycle: s.billingCycle,
            currentPeriodStart: s.currentPeriodStart.toISOString(),
            currentPeriodEnd: s.currentPeriodEnd.toISOString(),
          })),
          total,
        };
      }
      case ReportType.MERCHANT_PERFORMANCE:
      case ReportType.PLATFORM_OVERVIEW: {
        const where: Prisma.MerchantWhereInput =
          scope === 'MERCHANT' ? { id: merchantId! } : {};
        const [merchants, total] = await Promise.all([
          this.prisma.merchant.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              name: true,
              status: true,
              _count: { select: { orders: true, shipments: true, stores: true } },
            },
          }),
          this.prisma.merchant.count({ where }),
        ]);
        return {
          columns: ['merchantName', 'status', 'storesCount', 'ordersCount', 'shipmentsCount'],
          rows: merchants.map((m) => ({
            merchantName: m.name,
            status: m.status,
            storesCount: m._count.stores,
            ordersCount: m._count.orders,
            shipmentsCount: m._count.shipments,
          })),
          total,
        };
      }
      default:
        throw new BadRequestException(`Unsupported report type: ${String(reportType)}`);
    }
  }

  async createExportJob(
    scope: 'MERCHANT' | 'PLATFORM',
    merchantId: string | null,
    userId: string,
    dto: CreateReportExportDto,
    idempotencyKey?: string,
  ) {
    if (scope === 'MERCHANT' && !merchantId) {
      throw new BadRequestException('merchantId is required');
    }
    if (scope === 'MERCHANT' && dto.reportType === ReportType.PLATFORM_OVERVIEW) {
      throw new BadRequestException('Merchant cannot export platform overview report');
    }
    if (this.isProd && (!this.reportQueue || this.storage.getStatus() !== 'up')) {
      throw new ServiceUnavailableException(
        'Redis/BullMQ and Supabase Storage are required for report exports in production.',
      );
    }

    if (idempotencyKey && merchantId) {
      const existing = await this.prisma.reportExportJob.findUnique({
        where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
      });
      if (existing) return existing;
    }

    const jobRecord = await this.prisma.reportExportJob.create({
      data: {
        merchantId,
        requestedByUserId: userId,
        scope,
        reportType: dto.reportType,
        format: dto.format,
        status: ReportJobStatus.PENDING,
        filters: {
          preset: dto.preset,
          startDate: dto.startDate ?? null,
          endDate: dto.endDate ?? null,
          status: dto.status ?? null,
          carrierId: dto.carrierId ?? null,
        } as Prisma.InputJsonValue,
        idempotencyKey: idempotencyKey ?? null,
      },
    });

    if (this.reportQueue) {
      await this.reportQueue.add(
        'export-report',
        { jobId: jobRecord.id, scope, merchantId },
        { jobId: `report-${jobRecord.id}`, attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
      );
      return jobRecord;
    }

    return this.processExportJob(jobRecord.id, scope, merchantId);
  }

  async processExportJob(jobId: string, scope: 'MERCHANT' | 'PLATFORM', merchantId: string | null) {
    const job = await this.prisma.reportExportJob.findFirst({
      where: { id: jobId, ...(scope === 'MERCHANT' ? { merchantId } : {}) },
    });
    if (!job) throw new NotFoundException('Report export job not found');
    if (job.status === ReportJobStatus.COMPLETED) return job;

    await this.prisma.reportExportJob.update({
      where: { id: job.id },
      data: { status: ReportJobStatus.PROCESSING },
    });

    try {
      const f = job.filters as {
        preset?: string;
        startDate?: string | null;
        endDate?: string | null;
        status?: string | null;
        carrierId?: string | null;
      };
      const queryDto = Object.assign(new ReportQueryDto(), {
        preset: f.preset ?? 'last_30_days',
        startDate: f.startDate ?? undefined,
        endDate: f.endDate ?? undefined,
        status: f.status ?? undefined,
        carrierId: f.carrierId ?? undefined,
      });

      const { columns, rows } = await this.queryReportData(
        scope,
        merchantId,
        job.reportType,
        queryDto,
        true,
      );

      let buffer: Buffer;
      let ext: string;
      let contentType: string;

      if (job.format === ReportExportFormat.CSV) {
        const header = columns.map(sanitizeCsvCell).join(',');
        const lines = rows.map((r) => columns.map((c) => sanitizeCsvCell(r[c])).join(','));
        buffer = Buffer.from(`\uFEFF${[header, ...lines].join('\r\n')}`, 'utf8');
        ext = 'csv';
        contentType = 'text/csv; charset=utf-8';
      } else if (job.format === ReportExportFormat.XLSX) {
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet(job.reportType, { views: [{ rightToLeft: true }] });
        ws.addRow(columns);
        for (const r of rows) {
          ws.addRow(
            columns.map((c) => {
              const v = r[c];
              if (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) return `'${v}`;
              return v ?? '';
            }),
          );
        }
        const ab = await wb.xlsx.writeBuffer();
        buffer = Buffer.from(ab);
        ext = 'xlsx';
        contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      } else {
        buffer = await this.renderReportPdf(job.reportType, columns, rows);
        ext = 'pdf';
        contentType = 'application/pdf';
      }

      const safePrefix =
        scope === 'MERCHANT' ? `merchants/${merchantId}/reports` : 'platform/reports';
      const storagePath = `${safePrefix}/${job.id}.${ext}`;
      await this.storage.uploadPrivateFile(storagePath, buffer, contentType);
      const checksumSha256 = createHash('sha256').update(buffer).digest('hex');

      return this.prisma.reportExportJob.update({
        where: { id: job.id },
        data: {
          status: ReportJobStatus.COMPLETED,
          rowCount: rows.length,
          fileSizeBytes: buffer.length,
          storageBucket: this.storage.getBucketName(),
          storagePath,
          checksumSha256,
          expiresAt: new Date(Date.now() + EXPORT_TTL_HOURS * 3600_000),
          completedAt: new Date(),
        },
      });
    } catch (err) {
      await this.prisma.reportExportJob.update({
        where: { id: job.id },
        data: {
          status: ReportJobStatus.FAILED,
          errorMessage: err instanceof Error ? err.message : 'Report export failed',
        },
      });
      throw err;
    }
  }

  private async renderReportPdf(
    reportType: ReportType,
    columns: string[],
    rows: Array<Record<string, unknown>>,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 36, bufferPages: true });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      if (this.arabicFontPath) {
        doc.registerFont('Arabic', this.arabicFontPath);
        doc.font('Arabic');
      }

      doc.fontSize(14).text(shapeArabicForPdf(`شحنتي — تقرير ${reportType}`), { align: 'right' });
      doc.fontSize(9).text(`Generated: ${new Date().toISOString()} | Rows: ${rows.length}`);
      doc.moveDown(0.5);
      doc.fontSize(8).text(columns.join(' | '));
      doc.moveDown(0.3);

      for (const row of rows.slice(0, 200)) {
        const line = columns.map((c) => shapeArabicForPdf(String(row[c] ?? ''))).join(' | ');
        doc.text(line);
      }

      const range = doc.bufferedPageRange();
      for (let i = 0; i < range.count; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).text(`Page ${i + 1} / ${range.count}`, 36, doc.page.height - 28, {
          align: 'center',
        });
      }
      doc.end();
    });
  }

  async listExportJobs(scope: 'MERCHANT' | 'PLATFORM', merchantId: string | null) {
    return this.prisma.reportExportJob.findMany({
      where: scope === 'MERCHANT' ? { merchantId: merchantId! } : { scope: 'PLATFORM' },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getExportDownload(
    jobId: string,
    scope: 'MERCHANT' | 'PLATFORM',
    merchantId: string | null,
  ) {
    const job = await this.prisma.reportExportJob.findFirst({
      where: {
        id: jobId,
        ...(scope === 'MERCHANT' ? { merchantId: merchantId! } : { scope: 'PLATFORM' }),
      },
    });
    if (!job || !job.storagePath || job.status !== ReportJobStatus.COMPLETED) {
      throw new NotFoundException('Completed report export not found');
    }
    if (job.expiresAt && job.expiresAt < new Date()) {
      throw new BadRequestException('Report export file has expired');
    }
    if (this.storage.getStatus() === 'up') {
      const signedUrl = await this.storage.createSignedUrl(job.storagePath, 120);
      return { downloadUrl: signedUrl, expiresInSeconds: 120, storagePath: job.storagePath };
    }
    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production.');
    }
    const buf = await this.storage.downloadPrivateFile(job.storagePath);
    return {
      storagePath: job.storagePath,
      fileSizeBytes: buf.length,
      inlineBase64: buf.toString('base64'),
    };
  }
}
