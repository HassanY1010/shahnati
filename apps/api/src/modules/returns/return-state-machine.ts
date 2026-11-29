import { BadRequestException } from '@nestjs/common';
import { ReturnStatus } from '@prisma/client';

export const ALLOWED_RETURN_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  REQUESTED: [ReturnStatus.APPROVED, ReturnStatus.REJECTED, ReturnStatus.CANCELLED],
  APPROVED: [
    ReturnStatus.LABEL_PENDING,
    ReturnStatus.LABEL_READY,
    ReturnStatus.PICKUP_SCHEDULED,
    ReturnStatus.RECEIVED,
    ReturnStatus.CANCELLED,
  ],
  REJECTED: [],
  LABEL_PENDING: [ReturnStatus.LABEL_READY, ReturnStatus.CANCELLED],
  LABEL_READY: [
    ReturnStatus.PICKUP_SCHEDULED,
    ReturnStatus.IN_TRANSIT,
    ReturnStatus.RECEIVED,
    ReturnStatus.CANCELLED,
  ],
  PICKUP_SCHEDULED: [ReturnStatus.IN_TRANSIT, ReturnStatus.RECEIVED, ReturnStatus.CANCELLED],
  IN_TRANSIT: [ReturnStatus.RECEIVED],
  RECEIVED: [ReturnStatus.INSPECTED],
  INSPECTED: [ReturnStatus.COMPLETED],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidReturnTransition(from: ReturnStatus, to: ReturnStatus): boolean {
  return ALLOWED_RETURN_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertValidReturnTransition(from: ReturnStatus, to: ReturnStatus): void {
  if (!isValidReturnTransition(from, to)) {
    throw new BadRequestException(`Illegal return status transition from ${from} to ${to}`);
  }
}
