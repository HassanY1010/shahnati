import { BadRequestException } from '@nestjs/common';
import { ShipmentStatus } from '@prisma/client';

export const ALLOWED_SHIPMENT_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  DRAFT: [ShipmentStatus.PENDING_BOOKING, ShipmentStatus.BOOKING, ShipmentStatus.CANCELLED],
  PENDING_BOOKING: [ShipmentStatus.BOOKING, ShipmentStatus.CANCELLED],
  BOOKING: [
    ShipmentStatus.BOOKED,
    ShipmentStatus.BOOKING_UNKNOWN,
    ShipmentStatus.FAILED,
  ],
  BOOKING_UNKNOWN: [
    ShipmentStatus.BOOKED,
    ShipmentStatus.FAILED,
    ShipmentStatus.CANCELLED,
  ],
  FAILED: [ShipmentStatus.PENDING_BOOKING, ShipmentStatus.BOOKING, ShipmentStatus.CANCELLED],
  BOOKED: [
    ShipmentStatus.LABEL_PENDING,
    ShipmentStatus.LABEL_READY,
    ShipmentStatus.CANCEL_PENDING,
    ShipmentStatus.PICKED_UP,
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  LABEL_PENDING: [
    ShipmentStatus.LABEL_READY,
    ShipmentStatus.FAILED,
    ShipmentStatus.CANCEL_PENDING,
    ShipmentStatus.PICKED_UP,
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  LABEL_READY: [
    ShipmentStatus.CANCEL_PENDING,
    ShipmentStatus.PICKED_UP,
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  CANCEL_PENDING: [
    ShipmentStatus.CANCELLED,
    ShipmentStatus.BOOKED,
    ShipmentStatus.LABEL_READY,
  ],
  CANCELLED: [],
  PICKED_UP: [
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  IN_TRANSIT: [
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  OUT_FOR_DELIVERY: [
    ShipmentStatus.DELIVERY_FAILED,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  DELIVERY_FAILED: [
    ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.DELIVERED,
    ShipmentStatus.RETURNED,
  ],
  DELIVERED: [],
  RETURNED: [],
};

export function isValidShipmentTransition(from: ShipmentStatus, to: ShipmentStatus): boolean {
  return ALLOWED_SHIPMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertValidShipmentTransition(from: ShipmentStatus, to: ShipmentStatus): void {
  if (!isValidShipmentTransition(from, to)) {
    throw new BadRequestException(
      `Illegal shipment status transition from ${from} to ${to}`,
    );
  }
}
