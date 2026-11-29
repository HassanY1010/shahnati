import { ShipmentStatus, TrackingEventType } from '@prisma/client';
import type { NormalizedTrackingEventCode } from '../carriers/adapters/carrier-adapter.interface';

export function mapTrackingEventToPrisma(
  code: NormalizedTrackingEventCode,
): TrackingEventType {
  switch (code) {
    case 'SHIPMENT_CREATED':
      return TrackingEventType.SHIPMENT_CREATED;
    case 'PICKED_UP':
      return TrackingEventType.PICKED_UP;
    case 'IN_TRANSIT':
      return TrackingEventType.IN_TRANSIT;
    case 'ARRIVED_AT_FACILITY':
      return TrackingEventType.ARRIVED_AT_FACILITY;
    case 'OUT_FOR_DELIVERY':
      return TrackingEventType.OUT_FOR_DELIVERY;
    case 'DELIVERY_ATTEMPT_FAILED':
      return TrackingEventType.DELIVERY_ATTEMPT_FAILED;
    case 'DELIVERED':
      return TrackingEventType.DELIVERED;
    case 'RETURN_INITIATED':
      return TrackingEventType.RETURN_INITIATED;
    case 'RETURNED_TO_SENDER':
      return TrackingEventType.RETURNED_TO_SENDER;
    case 'EXCEPTION':
      return TrackingEventType.EXCEPTION;
    default:
      return TrackingEventType.UNKNOWN;
  }
}

/**
 * Maps a normalized tracking event to a target ShipmentStatus.
 * Returns null for informational/unknown events (UNKNOWN, EXCEPTION, ARRIVED_AT_FACILITY, etc.)
 * so unknown events NEVER automatically mutate shipment status.
 */
export function mapEventTypeToShipmentStatus(
  eventType: TrackingEventType,
): ShipmentStatus | null {
  switch (eventType) {
    case TrackingEventType.PICKED_UP:
      return ShipmentStatus.PICKED_UP;
    case TrackingEventType.IN_TRANSIT:
      return ShipmentStatus.IN_TRANSIT;
    case TrackingEventType.OUT_FOR_DELIVERY:
      return ShipmentStatus.OUT_FOR_DELIVERY;
    case TrackingEventType.DELIVERY_ATTEMPT_FAILED:
      return ShipmentStatus.DELIVERY_FAILED;
    case TrackingEventType.DELIVERED:
      return ShipmentStatus.DELIVERED;
    case TrackingEventType.RETURNED_TO_SENDER:
      return ShipmentStatus.RETURNED;
    default:
      return null;
  }
}
