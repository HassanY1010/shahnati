import { Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DependencyStatus } from '@shahnati/shared';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import { OutboundMetricsService } from '../common/metrics/outbound-metrics.service';
import type { EnvConfig } from '../config/env.validation';

export const SYSTEM_QUEUE_NAME = 'resala-system';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly redisUrl: string | undefined;
  private connection: Redis | null = null;
  private systemQueue: Queue | null = null;
  private systemWorker: Worker | null = null;
  private redisReady = false;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    @Optional() private readonly outboundMetrics?: OutboundMetricsService,
  ) {
    const rawUrl = this.configService.get('REDIS_URL', { infer: true });
    this.redisUrl = rawUrl && rawUrl.trim().length > 0 ? rawUrl.trim() : undefined;
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) {
      this.logger.warn('REDIS_URL is not configured; BullMQ queues/workers are disabled.');
      return;
    }

    try {
      this.connection = new Redis(this.redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
        retryStrategy: (times) => Math.min(times * 500, 5000),
      });
      this.outboundMetrics?.attachRedisMetrics(this.connection, 'system');

      this.connection.on('ready', () => {
        this.redisReady = true;
        this.logger.log('Redis connection is ready for BullMQ.');
      });

      this.connection.on('error', (err) => {
        this.redisReady = false;
        this.logger.warn(`Redis connection error: ${err.message}`);
      });

      this.connection.on('close', () => {
        this.redisReady = false;
      });

      await this.connection.connect();

      this.systemQueue = new Queue(SYSTEM_QUEUE_NAME, {
        connection: this.connection,
      });

      this.systemWorker = new Worker(
        SYSTEM_QUEUE_NAME,
        async (job: Job) => {
          this.logger.debug(`Processed system job ${job.id} (${job.name})`);
        },
        { connection: this.connection, drainDelay: 30 },
      );

      this.systemWorker.on('error', (err) => {
        this.logger.warn(`BullMQ worker error: ${err.message}`);
      });
    } catch (error) {
      this.redisReady = false;
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed to initialize Redis/BullMQ (continuing degraded): ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.systemWorker?.close();
    await this.systemQueue?.close();
    if (this.connection) {
      this.connection.disconnect();
    }
  }

  async checkHealth(): Promise<{ status: DependencyStatus }> {
    if (!this.redisUrl) {
      return { status: 'not_configured' };
    }
    if (!this.connection || !this.redisReady) {
      return { status: 'down' };
    }
    try {
      const pong = await this.connection.ping();
      return { status: pong === 'PONG' ? 'up' : 'down' };
    } catch {
      return { status: 'down' };
    }
  }

  getQueue(): Queue | null {
    return this.systemQueue;
  }
}
