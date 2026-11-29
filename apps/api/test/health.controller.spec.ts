import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DEFAULT_TIMEZONE } from '@shahnati/shared';
import type { EnvConfig } from '../src/config/env.validation';
import { HealthController } from '../src/modules/health/health.controller';
import { PrismaService } from '../src/prisma/prisma.service';
import { QueueService } from '../src/queue/queue.service';
import { SupabaseStorageService } from '../src/storage/supabase-storage.service';

describe('HealthController', () => {
  it('returns ok status with timezone and dependency status without secrets', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: (key: keyof EnvConfig) => {
              if (key === 'APP_NAME') return 'shahnati-api';
              if (key === 'NODE_ENV') return 'test';
              return undefined;
            },
          },
        },
        {
          provide: PrismaService,
          useValue: {
            checkHealth: jest.fn().mockResolvedValue({ status: 'not_configured' }),
          },
        },
        {
          provide: QueueService,
          useValue: {
            checkHealth: jest.fn().mockResolvedValue({ status: 'not_configured' }),
          },
        },
        {
          provide: SupabaseStorageService,
          useValue: {
            getStatus: jest.fn().mockReturnValue('not_configured'),
          },
        },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = await controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.timezone).toBe(DEFAULT_TIMEZONE);
    expect(result.dependencies.database.status).toBe('not_configured');
    expect(result.dependencies.redis.status).toBe('not_configured');
    expect(result.dependencies.storage.status).toBe('not_configured');
  });

  it('returns degraded status when database or redis is down', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: (key: keyof EnvConfig) => (key === 'APP_NAME' ? 'shahnati-api' : 'test'),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            checkHealth: jest.fn().mockResolvedValue({ status: 'down' }),
          },
        },
        {
          provide: QueueService,
          useValue: {
            checkHealth: jest.fn().mockResolvedValue({ status: 'not_configured' }),
          },
        },
        {
          provide: SupabaseStorageService,
          useValue: {
            getStatus: jest.fn().mockReturnValue('not_configured'),
          },
        },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = await controller.getHealth();

    expect(result.status).toBe('degraded');
    expect(result.dependencies.database.status).toBe('down');
  });
});
