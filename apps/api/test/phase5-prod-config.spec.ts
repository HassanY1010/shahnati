import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { runWithTenantContext } from '../src/common/context/tenant-context';
import type { EnvConfig } from '../src/config/env.validation';
import { AuditService } from '../src/modules/audit/audit.module';
import { OrderImportService } from '../src/modules/orders/order-import.service';
import { OrdersService } from '../src/modules/orders/orders.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { SupabaseStorageService } from '../src/storage/supabase-storage.service';

function createProdConfigService(overrides: Partial<EnvConfig> = {}) {
  const map: Record<string, unknown> = {
    NODE_ENV: 'production',
    SUPABASE_URL: '',
    SUPABASE_SERVICE_ROLE_KEY: '',
    SUPABASE_STORAGE_BUCKET: 'shahnati-private',
    REDIS_URL: '',
    ...overrides,
  };
  return {
    get: (key: string) => map[key],
  } as unknown as ConfigService<EnvConfig, true>;
}

describe('Phase 5: Production Redis & Supabase Storage Safety', () => {
  it('forbids local filesystem fallback in production for upload and download', async () => {
    const storage = new SupabaseStorageService(createProdConfigService());
    expect(storage.getStatus()).toBe('not_configured');

    await expect(
      storage.uploadPrivateFile('merchants/m1/imports/test.csv', Buffer.from('a,b'), 'text/csv'),
    ).rejects.toThrow(ServiceUnavailableException);

    await expect(
      storage.downloadPrivateFile('merchants/m1/imports/test.csv'),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('rejects order import in production when Redis/BullMQ is not configured without creating a job', async () => {
    const createMock = jest.fn();
    const prismaMock = {
      orderImportJob: {
        findUnique: jest.fn(),
        create: createMock,
      },
    } as unknown as PrismaService;

    const storageMock = {
      getStatus: jest.fn().mockReturnValue('up'),
      uploadPrivateFile: jest.fn(),
    } as unknown as SupabaseStorageService;

    const service = new OrderImportService(
      prismaMock,
      storageMock,
      {} as OrdersService,
      {} as AuditService,
      createProdConfigService({ REDIS_URL: '' }),
    );

    const file = {
      originalname: 'orders.csv',
      mimetype: 'text/csv',
      size: 20,
      buffer: Buffer.from('orderNumber\nORD-1'),
    } as Express.Multer.File;

    await expect(
      runWithTenantContext(
        {
          userId: 'u1',
          merchantId: 'm1',
          memberRoleCode: 'MERCHANT',
          permissions: ['orders:import'],
          isOwner: true,
        },
        () => service.enqueueImport({ file }),
      ),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(createMock).not.toHaveBeenCalled();
    expect(storageMock.uploadPrivateFile).not.toHaveBeenCalled();
  });

  it('rejects order import in production when Supabase Storage is not configured even if queue exists', async () => {
    const createMock = jest.fn();
    const prismaMock = {
      orderImportJob: {
        findUnique: jest.fn(),
        create: createMock,
      },
    } as unknown as PrismaService;

    const storage = new SupabaseStorageService(createProdConfigService());

    const service = new OrderImportService(
      prismaMock,
      storage,
      {} as OrdersService,
      {} as AuditService,
      createProdConfigService({ REDIS_URL: 'redis://localhost:6379' }),
    );
    // Simulate initialized BullMQ queue
    (service as unknown as { importQueue: unknown }).importQueue = { add: jest.fn() };

    const file = {
      originalname: 'orders.csv',
      mimetype: 'text/csv',
      size: 20,
      buffer: Buffer.from('orderNumber\nORD-1'),
    } as Express.Multer.File;

    await expect(
      runWithTenantContext(
        {
          userId: 'u1',
          merchantId: 'm1',
          memberRoleCode: 'MERCHANT',
          permissions: ['orders:import'],
          isOwner: true,
        },
        () => service.enqueueImport({ file }),
      ),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(createMock).not.toHaveBeenCalled();
  });
});
