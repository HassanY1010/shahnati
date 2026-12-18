import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DependencyStatus } from '@shahnati/shared';
import { OutboundMetricsService } from '../../common/metrics/outbound-metrics.service';
import type { EnvConfig } from '../../config/env.validation';

export interface EmailSendResult {
  status: 'SENT' | 'SKIPPED_UNCONFIGURED';
  providerMessageId?: string;
  message?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly apiKey: string | undefined;
  private readonly fromEmail: string;

  constructor(
    configService: ConfigService<EnvConfig, true>,
    @Optional() private readonly outboundMetrics?: OutboundMetricsService,
  ) {
    const rawKey = configService.get('RESEND_API_KEY', { infer: true });
    this.apiKey = rawKey && rawKey.trim().length > 0 ? rawKey.trim() : undefined;
    this.fromEmail = configService.get('RESEND_FROM_EMAIL', { infer: true });
    if (!this.apiKey) {
      this.logger.warn('RESEND_API_KEY not configured; email notifications are inactive.');
    }
  }

  getStatus(): DependencyStatus {
    return this.apiKey ? 'up' : 'not_configured';
  }

  renderBilingualTemplate(params: {
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
  }): string {
    return `
      <div style="font-family: Tahoma, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
        <div style="background: #0f172a; color: #ffffff; padding: 16px 24px;">
          <strong>SHAHNATI | شحنتي</strong>
        </div>
        <div dir="rtl" style="padding: 20px 24px; text-align: right; border-bottom: 1px solid #e2e8f0;">
          <h2 style="margin: 0 0 8px; color: #0f172a;">${params.titleAr}</h2>
          <p style="margin: 0; color: #334155; line-height: 1.6;">${params.bodyAr}</p>
        </div>
        <div dir="ltr" style="padding: 20px 24px; text-align: left;">
          <h3 style="margin: 0 0 8px; color: #0f172a;">${params.titleEn}</h3>
          <p style="margin: 0; color: #334155; line-height: 1.6;">${params.bodyEn}</p>
        </div>
      </div>
    `;
  }

  async sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    idempotencyKey?: string;
  }): Promise<EmailSendResult> {
    if (!this.apiKey) {
      return {
        status: 'SKIPPED_UNCONFIGURED',
        message: 'Resend API key is not configured',
      };
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
    if (params.idempotencyKey) {
      headers['Idempotency-Key'] = params.idempotencyKey.slice(0, 256);
    }

    const payload = JSON.stringify({
      from: this.fromEmail,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    });
    const payloadBytes = Buffer.byteLength(payload);

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers,
      body: payload,
    });

    if (!response.ok) {
      this.outboundMetrics?.record('resend', 'send_email', payloadBytes, true);
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`Resend API error (${response.status}): ${errText}`);
    }
    this.outboundMetrics?.record('resend', 'send_email', payloadBytes);

    const data = (await response.json()) as { id?: string };
    return {
      status: 'SENT',
      providerMessageId: data.id,
    };
  }
}
