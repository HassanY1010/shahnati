import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import type { DependencyStatus } from '@shahnati/shared';
import type { EnvConfig } from '../config/env.validation';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly isConfigured: boolean;

  constructor(private readonly configService: ConfigService<EnvConfig, true>) {
    const databaseUrl = configService.get('DATABASE_URL', { infer: true });
    super(
      databaseUrl
        ? { datasources: { db: { url: databaseUrl } } }
        : undefined,
    );
    this.isConfigured = Boolean(databaseUrl && databaseUrl.trim().length > 0);
  }

  async onModuleInit(): Promise<void> {
    if (!this.isConfigured) {
      this.logger.warn('DATABASE_URL is not configured; skipping initial Prisma connect.');
      return;
    }
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL via Prisma.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Initial PostgreSQL connection failed: ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isConfigured) {
      await this.$disconnect();
    }
  }

  async checkHealth(): Promise<{ status: DependencyStatus; latencyMs?: number }> {
    if (!this.isConfigured) {
      return { status: 'not_configured' };
    }
    const start = Date.now();
    try {
      await this.$queryRaw`SELECT 1`;
      return { status: 'up', latencyMs: Date.now() - start };
    } catch {
      return { status: 'down' };
    }
  }
}
