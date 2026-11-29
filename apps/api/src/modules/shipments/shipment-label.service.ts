import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LabelFormat, LabelStatus, RateSource } from '@prisma/client';
import * as bwipjs from 'bwip-js';
import PDFDocument from 'pdfkit';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const arabicReshaper = require('arabic-reshaper') as { convertArabic: (text: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const bidiFactory = require('bidi-js') as () => {
  getEmbeddingLevels: (text: string, dir?: 'rtl' | 'ltr') => { levels: number[] };
  getReorderedIndices: (text: string, levels: { levels: number[] }) => number[];
};

const bidi = bidiFactory();
const MAX_LABEL_BYTES = 2 * 1024 * 1024; // 2 MB

export function shapeArabicForPdf(input: string): string {
  if (!/[\u0600-\u06FF]/.test(input)) return input;
  const shaped = arabicReshaper.convertArabic(input);
  const embedding = bidi.getEmbeddingLevels(shaped, 'rtl');
  const indices = bidi.getReorderedIndices(shaped, embedding);
  return indices.map((idx) => shaped[idx] ?? '').join('');
}

@Injectable()
export class ShipmentLabelService {
  private readonly isProd: boolean;
  private readonly arabicFontPath: string | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    this.isProd = configService.get('NODE_ENV', { infer: true }) === 'production';
    const candidate = join(process.cwd(), 'assets', 'fonts', 'arabic-label.ttf');
    const monorepoCandidate = join(process.cwd(), 'apps', 'api', 'assets', 'fonts', 'arabic-label.ttf');
    this.arabicFontPath = existsSync(candidate)
      ? candidate
      : existsSync(monorepoCandidate)
        ? monorepoCandidate
        : null;
  }

  async generateAndStoreDemoLabel(params: {
    shipmentId: string;
    merchantId: string;
    internalShipmentNumber: string;
    trackingNumber: string;
    carrierName: string;
    isDemo: boolean;
    paymentType: string;
    weightKg: string;
    pickupAddress: { contactName: string; city: string };
    deliveryAddress: { contactName: string; city: string; district?: string; street?: string };
    format: LabelFormat;
    externalBuffer?: Buffer;
  }) {
    if (this.isProd && this.storage.getStatus() !== 'up') {
      throw new ServiceUnavailableException(
        'Supabase Storage is required in production to store shipping labels.',
      );
    }

    const pdfBuffer = params.externalBuffer ?? (await this.renderPdfLabel(params));

    if (pdfBuffer.length === 0 || pdfBuffer.length > MAX_LABEL_BYTES) {
      throw new BadRequestException('Generated label exceeds allowed size bounds');
    }
    if (params.format === LabelFormat.PDF && !pdfBuffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
      throw new BadRequestException('Invalid PDF label header');
    }

    const safeFileName = `${params.trackingNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const storagePath = `merchants/${params.merchantId}/shipments/${params.shipmentId}/labels/${safeFileName}`;
    if (storagePath.includes('..')) {
      throw new BadRequestException('Invalid storage path');
    }

    await this.storage.uploadPrivateFile(storagePath, pdfBuffer, 'application/pdf');
    const checksumSha256 = createHash('sha256').update(pdfBuffer).digest('hex');

    return this.prisma.shipmentLabel.upsert({
      where: { shipmentId: params.shipmentId },
      update: {
        storageBucket: this.storage.getBucketName(),
        storagePath,
        fileType: 'application/pdf',
        fileSize: pdfBuffer.length,
        labelFormat: params.format,
        checksumSha256,
        source: params.isDemo ? RateSource.DEMO_SIMULATED : RateSource.CARRIER_API,
        status: LabelStatus.READY,
        generatedAt: new Date(),
      },
      create: {
        shipmentId: params.shipmentId,
        merchantId: params.merchantId,
        storageBucket: this.storage.getBucketName(),
        storagePath,
        fileType: 'application/pdf',
        fileSize: pdfBuffer.length,
        labelFormat: params.format,
        checksumSha256,
        source: params.isDemo ? RateSource.DEMO_SIMULATED : RateSource.CARRIER_API,
        status: LabelStatus.READY,
        generatedAt: new Date(),
      },
    });
  }

  async getLabelDownload(shipmentId: string, merchantId: string) {
    const label = await this.prisma.shipmentLabel.findFirst({
      where: { shipmentId, merchantId, status: LabelStatus.READY },
    });
    if (!label) {
      throw new NotFoundException('Shipping label not found or not ready');
    }

    if (this.storage.getStatus() === 'up') {
      const signedUrl = await this.storage.createSignedUrl(label.storagePath, 120);
      return {
        label,
        downloadUrl: signedUrl,
        expiresInSeconds: 120,
      };
    }

    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production');
    }

    return {
      label,
      downloadUrl: `/api/v1/shipments/${shipmentId}/label/file`,
      expiresInSeconds: 120,
    };
  }

  async getLabelBinaryForDev(shipmentId: string, merchantId: string): Promise<Buffer> {
    if (this.isProd) {
      throw new ServiceUnavailableException('Use signed Supabase Storage URL in production');
    }
    const label = await this.prisma.shipmentLabel.findFirst({
      where: { shipmentId, merchantId, status: LabelStatus.READY },
    });
    if (!label) {
      throw new NotFoundException('Shipping label not found');
    }
    return this.storage.downloadPrivateFile(label.storagePath);
  }

  private async renderPdfLabel(params: {
    internalShipmentNumber: string;
    trackingNumber: string;
    carrierName: string;
    isDemo: boolean;
    paymentType: string;
    weightKg: string;
    pickupAddress: { contactName: string; city: string };
    deliveryAddress: { contactName: string; city: string; district?: string; street?: string };
  }): Promise<Buffer> {
    const [barcodePng, qrPng] = await Promise.all([
      bwipjs.toBuffer({
        bcid: 'code128',
        text: params.trackingNumber,
        scale: 2,
        height: 10,
        includetext: true,
        textxalign: 'center',
      }),
      bwipjs.toBuffer({
        bcid: 'qrcode',
        text: `SHAHNATI:${params.trackingNumber}:${params.internalShipmentNumber}`,
        scale: 3,
      }),
    ]);

    return new Promise<Buffer>((resolve, reject) => {
      // 4x6 inch shipping label (288 x 432 points)
      const doc = new PDFDocument({ size: [288, 432], margin: 14 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      if (this.arabicFontPath) {
        doc.registerFont('ArabicLabel', this.arabicFontPath);
        doc.font('ArabicLabel');
      }

      doc.fontSize(12).text('SHAHNATI', { align: 'left' });
      doc.fontSize(9).text(
        params.isDemo ? `${params.carrierName} [DEMO / SIMULATED]` : params.carrierName,
      );
      doc.moveDown(0.4);
      doc.moveTo(14, doc.y).lineTo(274, doc.y).stroke();
      doc.moveDown(0.4);

      doc.fontSize(9).text(`Tracking: ${params.trackingNumber}`);
      doc.fontSize(8).text(`Ref: ${params.internalShipmentNumber} | ${params.paymentType} | ${params.weightKg}kg`);
      doc.moveDown(0.5);

      doc.fontSize(8).text(`FROM: ${shapeArabicForPdf(params.pickupAddress.contactName)} (${shapeArabicForPdf(params.pickupAddress.city)})`);
      doc.moveDown(0.3);
      doc.fontSize(9).text(`TO: ${shapeArabicForPdf(params.deliveryAddress.contactName)}`);
      doc.fontSize(8).text(
        shapeArabicForPdf(
          [params.deliveryAddress.city, params.deliveryAddress.district, params.deliveryAddress.street]
            .filter(Boolean)
            .join(' - '),
        ),
      );

      doc.moveDown(0.8);
      doc.image(barcodePng, 24, doc.y, { width: 240 });
      doc.moveDown(4.2);
      doc.image(qrPng, 104, doc.y, { width: 80 });

      doc.end();
    });
  }

  async generateAndStoreReturnLabel(params: {
    returnRequestId: string;
    merchantId: string;
    returnNumber: string;
    trackingNumber: string;
    carrierName: string;
    isDemo: boolean;
    pickupAddress: { contactName: string; city: string; district?: string; street?: string };
    deliveryAddress: { contactName: string; city: string; district?: string; street?: string };
    format: LabelFormat;
  }) {
    if (this.isProd && this.storage.getStatus() !== 'up') {
      throw new ServiceUnavailableException(
        'Supabase Storage is required in production to store return labels.',
      );
    }

    const pdfBuffer = await this.renderPdfLabel({
      internalShipmentNumber: `RMA:${params.returnNumber}`,
      trackingNumber: params.trackingNumber,
      carrierName: `${params.carrierName} [RETURN]`,
      isDemo: params.isDemo,
      paymentType: 'RETURN',
      weightKg: '1.000',
      pickupAddress: params.pickupAddress,
      deliveryAddress: params.deliveryAddress,
    });

    if (pdfBuffer.length === 0 || pdfBuffer.length > MAX_LABEL_BYTES) {
      throw new BadRequestException('Generated return label exceeds allowed size bounds');
    }

    const safeFileName = `${params.trackingNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const storagePath = `merchants/${params.merchantId}/returns/${params.returnRequestId}/labels/${safeFileName}`;
    if (storagePath.includes('..')) {
      throw new BadRequestException('Invalid storage path');
    }

    await this.storage.uploadPrivateFile(storagePath, pdfBuffer, 'application/pdf');
    const checksumSha256 = createHash('sha256').update(pdfBuffer).digest('hex');

    return this.prisma.returnLabel.upsert({
      where: { returnRequestId: params.returnRequestId },
      update: {
        storageBucket: this.storage.getBucketName(),
        storagePath,
        fileType: 'application/pdf',
        fileSize: pdfBuffer.length,
        labelFormat: params.format,
        checksumSha256,
        source: params.isDemo ? RateSource.DEMO_SIMULATED : RateSource.CARRIER_API,
        status: LabelStatus.READY,
        generatedAt: new Date(),
      },
      create: {
        returnRequestId: params.returnRequestId,
        merchantId: params.merchantId,
        storageBucket: this.storage.getBucketName(),
        storagePath,
        fileType: 'application/pdf',
        fileSize: pdfBuffer.length,
        labelFormat: params.format,
        checksumSha256,
        source: params.isDemo ? RateSource.DEMO_SIMULATED : RateSource.CARRIER_API,
        status: LabelStatus.READY,
        generatedAt: new Date(),
      },
    });
  }

  async getReturnLabelDownload(returnRequestId: string, merchantId: string) {
    const label = await this.prisma.returnLabel.findFirst({
      where: { returnRequestId, merchantId, status: LabelStatus.READY },
    });
    if (!label) {
      throw new NotFoundException('Return label not found or not ready');
    }

    if (this.storage.getStatus() === 'up') {
      const signedUrl = await this.storage.createSignedUrl(label.storagePath, 120);
      return {
        label,
        downloadUrl: signedUrl,
        expiresInSeconds: 120,
      };
    }

    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production');
    }

    return {
      label,
      downloadUrl: `/api/v1/returns/${returnRequestId}/label/file`,
      expiresInSeconds: 120,
    };
  }

  async getReturnLabelBinaryForDev(returnRequestId: string, merchantId: string): Promise<Buffer> {
    if (this.isProd) {
      throw new ServiceUnavailableException('Use signed Supabase Storage URL in production');
    }
    const label = await this.prisma.returnLabel.findFirst({
      where: { returnRequestId, merchantId, status: LabelStatus.READY },
    });
    if (!label) {
      throw new NotFoundException('Return label not found');
    }
    return this.storage.downloadPrivateFile(label.storagePath);
  }
}
