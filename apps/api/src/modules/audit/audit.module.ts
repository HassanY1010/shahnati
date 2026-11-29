import { Global, Injectable, Module } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'tokenhash',
  'secret',
]);

function sanitizeMetadata(input: unknown): Prisma.InputJsonValue | undefined {
  if (input === null || input === undefined) return undefined;
  if (typeof input !== 'object') return input as Prisma.InputJsonValue;
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeMetadata(item) ?? null) as Prisma.InputJsonValue;
  }
  const result: Record<string, Prisma.InputJsonValue> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      continue;
    }
    const clean = sanitizeMetadata(value);
    if (clean !== undefined) {
      result[key] = clean;
    }
  }
  return result as Prisma.InputJsonValue;
}

export interface AuditEntryInput {
  actorUserId?: string | null;
  merchantId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    entry: AuditEntryInput,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        merchantId: entry.merchantId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
        metadata: sanitizeMetadata(entry.metadata),
      },
    });
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
