import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, ShipmentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { assertValidShipmentTransition } from './shipment-state-machine';

@Injectable()
export class ShipmentLifecycleService {
  constructor(private readonly prisma: PrismaService) {}

  async transitionWithLock(params: {
    shipmentId: string;
    merchantId: string;
    toStatus: ShipmentStatus;
    actorUserId?: string;
    source: string;
    reason?: string;
    metadata?: Record<string, unknown>;
    extraData?: Prisma.ShipmentUpdateInput;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Acquire row-level lock to serialize concurrent state transitions
      const locked = await tx.$queryRaw<Array<{ id: string; shipment_status: ShipmentStatus }>>`
        SELECT id, shipment_status
        FROM shipments
        WHERE id = ${params.shipmentId}::uuid AND merchant_id = ${params.merchantId}::uuid
        FOR UPDATE
      `;

      const row = locked[0];
      if (!row) {
        throw new NotFoundException('Shipment not found');
      }

      const fromStatus = row.shipment_status;
      assertValidShipmentTransition(fromStatus, params.toStatus);

      const updated = await tx.shipment.update({
        where: { id: row.id },
        data: {
          shipmentStatus: params.toStatus,
          ...(params.extraData ?? {}),
        },
      });

      await tx.shipmentStatusHistory.create({
        data: {
          shipmentId: row.id,
          fromStatus,
          toStatus: params.toStatus,
          actorUserId: params.actorUserId ?? null,
          source: params.source,
          reason: params.reason ?? null,
          metadata: (params.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        },
      });

      return updated;
    });
  }
}
