import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DEFAULT_TIMEZONE, type HealthCheckResponse } from '@shahnati/shared';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../queue/queue.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly storageService: SupabaseStorageService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API, database, Redis, and storage health' })
  @ApiOkResponse({ description: 'Service health report without sensitive details' })
  async getHealth(): Promise<HealthCheckResponse> {
    const [database, redis] = await Promise.all([
      this.prisma.checkHealth(),
      this.queueService.checkHealth(),
    ]);
    const storageStatus = this.storageService.getStatus();

    const isDegraded = database.status === 'down' || redis.status === 'down';

    return {
      status: isDegraded ? 'degraded' : 'ok',
      service: this.configService.get('APP_NAME', { infer: true }),
      environment: this.configService.get('NODE_ENV', { infer: true }),
      timestamp: new Date().toISOString(),
      timezone: DEFAULT_TIMEZONE,
      uptimeSeconds: Math.floor(process.uptime()),
      dependencies: {
        database,
        redis,
        storage: { status: storageStatus },
      },
    };
  }
}
