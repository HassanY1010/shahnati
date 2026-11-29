import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { StoreIntegrationStatus, StoreStatus, type Prisma } from '@prisma/client';
import { requireTenantContext } from '../../common/context/tenant-context';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { EntitlementService } from '../subscriptions/entitlement.service';
import { StoreAdapterRegistry } from './adapters/store-adapters';
import type {
  CreateStoreDto,
  ListStoresQueryDto,
  UpdateStoreCredentialsDto,
  UpdateStoreDto,
} from './dto/store.dto';

function toSafeStoreDto(store: {
  id: string;
  merchantId: string;
  name: string;
  platform: string;
  externalStoreId: string | null;
  storeUrl: string | null;
  businessType: string | null;
  city: string | null;
  status: StoreStatus;
  integrationStatus: StoreIntegrationStatus;
  encryptedCredentials: string | null;
  lastSyncAt: Date | null;
  lastSyncStatus: string | null;
  lastSyncError: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: store.id,
    merchantId: store.merchantId,
    name: store.name,
    platform: store.platform,
    externalStoreId: store.externalStoreId,
    storeUrl: store.storeUrl,
    businessType: store.businessType,
    city: store.city,
    status: store.status,
    integrationStatus: store.integrationStatus,
    hasCredentials: Boolean(store.encryptedCredentials),
    lastSyncAt: store.lastSyncAt,
    lastSyncStatus: store.lastSyncStatus,
    lastSyncError: store.lastSyncError,
    createdAt: store.createdAt,
    updatedAt: store.updatedAt,
  };
}

@Injectable()
export class StoresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly encryptionService: EncryptionService,
    private readonly adapterRegistry: StoreAdapterRegistry,
    @Optional() private readonly entitlementService?: EntitlementService,
  ) {}

  async createStore(dto: CreateStoreDto, meta: { ipAddress?: string; userAgent?: string }) {
    const tenant = requireTenantContext();
    if (!this.entitlementService) {
      throw new ServiceUnavailableException('Entitlement verification service is unavailable');
    }
    const entitlementService = this.entitlementService;

    if (dto.externalStoreId) {
      const duplicate = await this.prisma.store.findFirst({
        where: {
          merchantId: tenant.merchantId,
          platform: dto.platform,
          externalStoreId: dto.externalStoreId.trim(),
          deletedAt: null,
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException(
          'A store with this platform and externalStoreId already exists for this merchant',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await entitlementService.assertCanCreateStore(tenant.merchantId, tx);

      const created = await tx.store.create({
        data: {
          merchantId: tenant.merchantId,
          name: dto.name.trim(),
          platform: dto.platform,
          externalStoreId: dto.externalStoreId?.trim() || null,
          storeUrl: dto.storeUrl?.trim() || null,
          businessType: dto.businessType?.trim() || null,
          city: dto.city?.trim() || null,
          status: StoreStatus.ACTIVE,
          integrationStatus: StoreIntegrationStatus.NOT_CONNECTED,
          settings: dto.settings as Prisma.InputJsonValue | undefined,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'STORE_CREATED',
          entityType: 'Store',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { platform: created.platform, name: created.name },
        },
        tx,
      );

      return toSafeStoreDto(created);
    });
  }

  async listStores(query: ListStoresQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.StoreWhereInput = {
      merchantId: tenant.merchantId,
      deletedAt: null,
      ...(query.platform ? { platform: query.platform } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search.trim(), mode: 'insensitive' } },
              { externalStoreId: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.store.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.store.count({ where }),
    ]);

    return {
      items: rows.map(toSafeStoreDto),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getStore(storeId: string) {
    const tenant = requireTenantContext();
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }
    return toSafeStoreDto(store);
  }

  async updateStore(
    storeId: string,
    dto: UpdateStoreDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (dto.externalStoreId && dto.externalStoreId.trim() !== store.externalStoreId) {
      const dup = await this.prisma.store.findFirst({
        where: {
          merchantId: tenant.merchantId,
          platform: store.platform,
          externalStoreId: dto.externalStoreId.trim(),
          deletedAt: null,
          NOT: { id: store.id },
        },
        select: { id: true },
      });
      if (dup) {
        throw new ConflictException('External store ID already exists for this platform');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.store.update({
        where: { id: store.id },
        data: {
          name: dto.name?.trim(),
          externalStoreId: dto.externalStoreId?.trim(),
          storeUrl: dto.storeUrl?.trim(),
          businessType: dto.businessType?.trim(),
          city: dto.city?.trim(),
          status: dto.status,
          integrationStatus:
            dto.status === StoreStatus.DISABLED ? StoreIntegrationStatus.DISABLED : undefined,
          settings: dto.settings as Prisma.InputJsonValue | undefined,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'STORE_UPDATED',
          entityType: 'Store',
          entityId: store.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { updatedFields: Object.keys(dto) },
        },
        tx,
      );

      return toSafeStoreDto(updated);
    });
  }

  async updateCredentials(
    storeId: string,
    dto: UpdateStoreCredentialsDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const adapter = this.adapterRegistry.getAdapter(store.platform);
    const validation = adapter.validateCredentials(dto.credentials);
    if (!validation.valid) {
      throw new BadRequestException(
        `Missing required credentials for ${store.platform}: ${validation.missingFields.join(', ')}`,
      );
    }

    const encryptedCredentials = this.encryptionService.encryptJson(dto.credentials);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.store.update({
        where: { id: store.id },
        data: {
          encryptedCredentials,
          integrationStatus: StoreIntegrationStatus.NOT_CONNECTED,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'STORE_CREDENTIALS_UPDATED',
          entityType: 'Store',
          entityId: store.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { platform: store.platform },
        },
        tx,
      );

      return toSafeStoreDto(updated);
    });
  }

  async testConnection(storeId: string) {
    const tenant = requireTenantContext();
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }
    if (store.status === StoreStatus.DISABLED) {
      return {
        status: StoreIntegrationStatus.DISABLED,
        message: 'Store is disabled.',
      };
    }

    const adapter = this.adapterRegistry.getAdapter(store.platform);
    const decrypted = store.encryptedCredentials
      ? this.encryptionService.decryptJson(store.encryptedCredentials)
      : {};

    const result = await adapter.testConnection(decrypted);
    await this.prisma.store.update({
      where: { id: store.id },
      data: {
        integrationStatus: result.status,
        lastSyncError: result.status === StoreIntegrationStatus.ERROR ? result.message : null,
      },
    });

    return result;
  }

  async deleteStore(
    storeId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    const tenant = requireTenantContext();
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.store.update({
        where: { id: store.id },
        data: {
          deletedAt: new Date(),
          status: StoreStatus.DISABLED,
          integrationStatus: StoreIntegrationStatus.DISABLED,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'STORE_DELETED',
          entityType: 'Store',
          entityId: store.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });
  }
}
