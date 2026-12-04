import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import type { EnvConfig } from '../../config/env.validation';

export interface MetricBucket {
  destination: string;
  operation: string;
  count: number;
  totalBytes: number;
  errors: number;
  retries: number;
}

const SUMMARY_INTERVAL_MS = 15 * 60 * 1000;

@Injectable()
export class OutboundMetricsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboundMetricsService.name);
  private readonly enabled: boolean;
  private buckets = new Map<string, MetricBucket>();
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly configService: ConfigService<EnvConfig, true>) {
    this.enabled = Boolean(this.configService.get('OUTBOUND_METRICS_ENABLED', { infer: true }));
  }

  onModuleInit(): void {
    if (!this.enabled) return;
    this.logger.log('OutboundMetricsService enabled (15-minute summary interval).');
    this.timer = setInterval(() => {
      this.flushSummary();
    }, SUMMARY_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.enabled && this.buckets.size > 0) {
      this.flushSummary();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  record(
    destination: string,
    operation: string,
    bytes: number,
    isError = false,
    isRetry = false,
  ): void {
    if (!this.enabled) return;
    const key = `${destination}::${operation}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = {
        destination,
        operation,
        count: 0,
        totalBytes: 0,
        errors: 0,
        retries: 0,
      };
      this.buckets.set(key, bucket);
    }
    bucket.count += 1;
    bucket.totalBytes += Math.max(0, bytes);
    if (isError) bucket.errors += 1;
    if (isRetry) bucket.retries += 1;
  }

  inferStorageOperation(path: string): 'reports' | 'imports' | 'labels' | 'attachments' | 'other' {
    if (path.includes('/reports/')) return 'reports';
    if (path.includes('/imports/')) return 'imports';
    if (path.includes('/labels/')) return 'labels';
    if (path.startsWith('shipments/')) return 'attachments';
    return 'other';
  }

  attachRedisMetrics(client: Redis, label: string): void {
    if (!this.enabled) return;

    const origSendCommand = client.sendCommand.bind(client);
    client.sendCommand = ((command: { name?: string; args?: unknown[] }, stream?: unknown) => {
      if (command && typeof command.name === 'string') {
        let bytes = Buffer.byteLength(command.name);
        if (Array.isArray(command.args)) {
          for (const arg of command.args) {
            if (arg !== null && arg !== undefined) {
              bytes += Buffer.isBuffer(arg) ? arg.length : Buffer.byteLength(String(arg));
            }
          }
        }
        this.record('redis', `cmd:${command.name}`, bytes);
      }
      return origSendCommand(command as never, stream as never);
    }) as typeof client.sendCommand;

    client.on('error', () => {
      this.record('redis', `conn:${label}`, 0, true, false);
    });

    client.on('reconnecting', () => {
      this.record('redis', `conn:${label}`, 0, false, true);
    });
  }

  getSnapshot(): Array<MetricBucket & { avgBytes: number }> {
    return Array.from(this.buckets.values()).map((b) => ({
      ...b,
      avgBytes: b.count > 0 ? Math.round(b.totalBytes / b.count) : 0,
    }));
  }

  flushSummary(): void {
    if (!this.enabled) return;
    const summary = this.getSnapshot();
    this.buckets.clear();
    if (summary.length === 0) {
      this.logger.log('[OutboundMetrics] 15m summary: no outbound operations recorded.');
      return;
    }
    this.logger.log(
      `[OutboundMetrics] 15m summary: ${JSON.stringify({
        windowMinutes: 15,
        destinations: summary,
      })}`,
    );
  }
}
