import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CarrierAccountStatus,
  CarrierConnectionStatus,
  CarrierStatus,
  type Prisma,
} from '@prisma/client';
import { requireTenantContext } from '../../common/context/tenant-context';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { CarrierAdapterException } from './adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from './adapters/carrier-adapter.registry';
import { executeWithCarrierPolicy } from './adapters/carrier-execution.policy';
import type {
  CreateCarrierAccountDto,
  ListCarrierAccountsQueryDto,
  ListCarriersQueryDto,
  UpdateCarrierAccountDto,
} from './dto/carrier.dto';

function toSafeCarrierAccount(account: {
  id: string;
  merchantId: string;
  carrierId: string;
  accountLabel: string;
  externalAccountId: string | null;
  status: CarrierAccountStatus;
  connectionStatus: CarrierConnectionStatus;
  encryptedCredentials: string | null;
  settings: Prisma.JsonValue;
  lastTestedAt: Date | null;
  lastTestMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  carrier?: unknown;
}) {
  return {
    id: account.id,
    merchantId: account.merchantId,
    carrierId: account.carrierId,
    accountLabel: account.accountLabel,
    externalAccountId: account.externalAccountId,
    status: account.status,
    connectionStatus: account.connectionStatus,
    hasCredentials: Boolean(account.encryptedCredentials),
    settings: account.settings,
    lastTestedAt: account.lastTestedAt,
    lastTestMessage: account.lastTestMessage,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    ...(account.carrier ? { carrier: account.carrier } : {}),
  };
}

@Injectable()
export class CarriersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly encryption: EncryptionService,
    private readonly registry: CarrierAdapterRegistry,
  ) {}

  async listCarriers(query: ListCarriersQueryDto) {
    return this.prisma.carrier.findMany({
      where: {
        status: CarrierStatus.ACTIVE,
        ...(query.isDemo !== undefined ? { isDemo: query.isDemo } : {}),
      },
      include: { capability: true },
      orderBy: [{ isDemo: 'desc' }, { code: 'asc' }],
    });
  }

  async getCarrier(carrierId: string) {
    const carrier = await this.prisma.carrier.findUnique({
      where: { id: carrierId },
      include: { capability: true },
    });
    if (!carrier) {
      throw new NotFoundException('Carrier not found');
    }
    return carrier;
  }

  async createAccount(
    dto: CreateCarrierAccountDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const carrier = await this.prisma.carrier.findUnique({
      where: { id: dto.carrierId },
    });
    if (!carrier || carrier.status !== CarrierStatus.ACTIVE) {
      throw new NotFoundException('Active carrier not found');
    }

    const adapter = this.registry.resolve(carrier.adapterKey);

    const existing = await this.prisma.carrierAccount.findFirst({
      where: {
        merchantId: tenant.merchantId,
        carrierId: carrier.id,
        accountLabel: dto.accountLabel.trim(),
        deletedAt: null,
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Carrier account with this label already exists');
    }

    let encryptedCredentials: string | null = null;
    if (dto.credentials && Object.keys(dto.credentials).length > 0) {
      const validation = adapter.validateConfiguration(dto.credentials, dto.settings);
      if (!validation.valid) {
        throw new BadRequestException(
          `Incomplete credentials for ${carrier.code}. Missing: ${validation.missingFields.join(', ')}`,
        );
      }
      encryptedCredentials = this.encryption.encryptJson(dto.credentials);
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.carrierAccount.create({
        data: {
          merchantId: tenant.merchantId,
          carrierId: carrier.id,
          accountLabel: dto.accountLabel.trim(),
          externalAccountId: dto.externalAccountId?.trim() || null,
          status: CarrierAccountStatus.ACTIVE,
          connectionStatus: CarrierConnectionStatus.NOT_CONFIGURED,
          encryptedCredentials,
          settings: dto.settings as Prisma.InputJsonValue | undefined,
        },
        include: { carrier: { include: { capability: true } } },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'CARRIER_ACCOUNT_CREATED',
          entityType: 'CarrierAccount',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { carrierCode: carrier.code, isDemo: carrier.isDemo },
        },
        tx,
      );

      return toSafeCarrierAccount(created);
    });
  }

  async listAccounts(query: ListCarrierAccountsQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.CarrierAccountWhereInput = {
      merchantId: tenant.merchantId,
      deletedAt: null,
      ...(query.carrierId ? { carrierId: query.carrierId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.carrierAccount.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { carrier: { include: { capability: true } } },
      }),
      this.prisma.carrierAccount.count({ where }),
    ]);

    return {
      items: rows.map(toSafeCarrierAccount),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getAccount(accountId: string) {
    const tenant = requireTenantContext();
    const account = await this.prisma.carrierAccount.findFirst({
      where: { id: accountId, merchantId: tenant.merchantId, deletedAt: null },
      include: { carrier: { include: { capability: true } } },
    });
    if (!account) {
      throw new NotFoundException('Carrier account not found');
    }
    return toSafeCarrierAccount(account);
  }

  async updateAccount(
    accountId: string,
    dto: UpdateCarrierAccountDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const account = await this.prisma.carrierAccount.findFirst({
      where: { id: accountId, merchantId: tenant.merchantId, deletedAt: null },
      include: { carrier: true },
    });
    if (!account) {
      throw new NotFoundException('Carrier account not found');
    }

    const adapter = this.registry.resolve(account.carrier.adapterKey);
    let encryptedCredentials: string | undefined;
    if (dto.credentials && Object.keys(dto.credentials).length > 0) {
      const validation = adapter.validateConfiguration(dto.credentials, dto.settings);
      if (!validation.valid) {
        throw new BadRequestException(
          `Incomplete credentials for ${account.carrier.code}. Missing: ${validation.missingFields.join(', ')}`,
        );
      }
      encryptedCredentials = this.encryption.encryptJson(dto.credentials);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.carrierAccount.update({
        where: { id: account.id },
        data: {
          accountLabel: dto.accountLabel?.trim(),
          externalAccountId: dto.externalAccountId?.trim(),
          status: dto.status,
          connectionStatus:
            dto.status === CarrierAccountStatus.DISABLED
              ? CarrierConnectionStatus.DISABLED
              : encryptedCredentials
                ? CarrierConnectionStatus.NOT_CONFIGURED
                : undefined,
          encryptedCredentials,
          settings: dto.settings as Prisma.InputJsonValue | undefined,
        },
        include: { carrier: { include: { capability: true } } },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'CARRIER_ACCOUNT_UPDATED',
          entityType: 'CarrierAccount',
          entityId: account.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { updatedFields: Object.keys(dto).filter((k) => k !== 'credentials') },
        },
        tx,
      );

      return toSafeCarrierAccount(updated);
    });
  }

  async testAccountConnection(
    accountId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const account = await this.prisma.carrierAccount.findFirst({
      where: { id: accountId, merchantId: tenant.merchantId, deletedAt: null },
      include: { carrier: true },
    });
    if (!account) {
      throw new NotFoundException('Carrier account not found');
    }

    if (account.status === CarrierAccountStatus.DISABLED) {
      return {
        connectionStatus: CarrierConnectionStatus.DISABLED,
        isDemo: account.carrier.isDemo,
        message: 'Carrier account is disabled',
      };
    }

    const adapter = this.registry.resolve(account.carrier.adapterKey);
    const decrypted = account.encryptedCredentials
      ? this.encryption.decryptJson(account.encryptedCredentials)
      : {};
    const settings = (account.settings as Record<string, unknown> | null) ?? undefined;

    try {
      const { result, durationMs } = await executeWithCarrierPolicy(
        adapter,
        () => adapter.testConnection(decrypted, settings),
        { timeoutMs: 4000, maxRetries: 1, idempotent: true },
      );

      // Strict safeguard: Demo carriers can NEVER become CONNECTED
      const safeStatus =
        account.carrier.isDemo && result.connectionStatus === CarrierConnectionStatus.CONNECTED
          ? CarrierConnectionStatus.SIMULATED_READY
          : result.connectionStatus;

      await this.prisma.$transaction(async (tx) => {
        await tx.carrierAccount.update({
          where: { id: account.id },
          data: {
            connectionStatus: safeStatus,
            lastTestedAt: new Date(),
            lastTestMessage: result.message,
          },
        });

        await tx.carrierSyncLog.create({
          data: {
            carrierId: account.carrierId,
            carrierAccountId: account.id,
            merchantId: tenant.merchantId,
            operation: 'TEST_CONNECTION',
            isSuccess: safeStatus !== CarrierConnectionStatus.ERROR,
            durationMs,
            message: result.message,
          },
        });

        await this.auditService.record(
          {
            actorUserId: tenant.userId,
            merchantId: tenant.merchantId,
            action: 'CARRIER_CONNECTION_TESTED',
            entityType: 'CarrierAccount',
            entityId: account.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            metadata: { connectionStatus: safeStatus, isDemo: account.carrier.isDemo },
          },
          tx,
        );
      });

      return { ...result, connectionStatus: safeStatus };
    } catch (err) {
      const normalized =
        err instanceof CarrierAdapterException ? err.normalized : adapter.normalizeError(err);

      await this.prisma.$transaction(async (tx) => {
        await tx.carrierAccount.update({
          where: { id: account.id },
          data: {
            connectionStatus: CarrierConnectionStatus.ERROR,
            lastTestedAt: new Date(),
            lastTestMessage: normalized.message,
          },
        });

        await tx.carrierSyncLog.create({
          data: {
            carrierId: account.carrierId,
            carrierAccountId: account.id,
            merchantId: tenant.merchantId,
            operation: 'TEST_CONNECTION',
            isSuccess: false,
            durationMs: 0,
            errorCategory: normalized.category,
            message: normalized.message,
          },
        });
      });

      throw new BadRequestException(normalized.message);
    }
  }

  async deleteAccount(
    accountId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    const tenant = requireTenantContext();
    const account = await this.prisma.carrierAccount.findFirst({
      where: { id: accountId, merchantId: tenant.merchantId, deletedAt: null },
    });
    if (!account) {
      throw new NotFoundException('Carrier account not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.carrierAccount.update({
        where: { id: account.id },
        data: {
          deletedAt: new Date(),
          status: CarrierAccountStatus.DISABLED,
          connectionStatus: CarrierConnectionStatus.DISABLED,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'CARRIER_ACCOUNT_DELETED',
          entityType: 'CarrierAccount',
          entityId: account.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
    });
  }
}
