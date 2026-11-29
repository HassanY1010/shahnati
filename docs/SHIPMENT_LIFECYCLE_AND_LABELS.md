# SHAHNATI — Shipment Lifecycle & Labels (Phase 8)

## 1. Overview

Phase 8 implements the end-to-end **Shipment Lifecycle and Labels** engine inside the SHAHNATI Modular Monolith (`apps/api/src/modules/shipments` and `apps/web/src/app/dashboard/shipments`).

Core responsibilities:
- Creating shipments strictly from an existing `Order` and a valid, non-expired `ShippingQuote` belonging to the authenticated `TenantContext` (`merchantId`).
- Enforcing an explicit **Shipment State Machine** protected by PostgreSQL row-level locking (`SELECT ... FOR UPDATE`).
- Booking shipments with carriers via the unified `CarrierAdapter` contract (`createShipment`, `cancelShipment`, `getLabel`).
- Handling ambiguous carrier timeouts safely via `BOOKING_UNKNOWN` without blind retries.
- Generating bilingual Arabic/English PDF shipping labels (`pdfkit` + `bwip-js` Code128 & QR + `arabic-reshaper` + `bidi-js` + embedded `arabic-label.ttf`) and storing them in private object storage.
- Cancelling shipments only when `CarrierCapability.supportsCancelShipment` allows it, and reverting `CANCEL_PENDING` if the carrier rejects cancellation.

---

## 2. Shipment State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING_BOOKING
    DRAFT --> CANCELLED
    PENDING_BOOKING --> BOOKING
    PENDING_BOOKING --> FAILED
    BOOKING --> BOOKED
    BOOKING --> BOOKING_UNKNOWN
    BOOKING --> FAILED
    BOOKING_UNKNOWN --> BOOKED
    BOOKING_UNKNOWN --> FAILED
    BOOKED --> LABEL_PENDING
    BOOKED --> LABEL_READY
    BOOKED --> CANCEL_PENDING
    LABEL_PENDING --> LABEL_READY
    LABEL_PENDING --> FAILED
    LABEL_PENDING --> CANCEL_PENDING
    LABEL_READY --> CANCEL_PENDING
    FAILED --> PENDING_BOOKING
    FAILED --> CANCELLED
    CANCEL_PENDING --> CANCELLED
    CANCEL_PENDING --> BOOKED
    CANCEL_PENDING --> LABEL_READY
```

### Concurrency Protection
Every state transition in `ShipmentLifecycleService.transitionWithLock()` runs inside a PostgreSQL transaction and acquires an exclusive row lock:

```sql
SELECT id, shipment_status FROM shipments WHERE id = $1 AND merchant_id = $2 FOR UPDATE
```

Concurrent booking calls (`POST /api/v1/shipments/:id/book`) cannot both transition `DRAFT -> PENDING_BOOKING -> BOOKING`; the second request either waits for the lock and fails the transition check or receives `409 Conflict`.

---

## 3. Booking Idempotency & `BOOKING_UNKNOWN`

- `POST /api/v1/shipments` supports `Idempotency-Key` scoped per merchant (`@@unique([merchantId, idempotencyKey])`).
- Duplicate active shipments for the same `Order` are blocked unless prior shipments are `CANCELLED` or `FAILED`.
- Client-supplied prices, carrier references, or tracking numbers are ignored; financial values (`shippingCost`, `declaredValue`, `paymentType`) are copied from the server-verified `ShippingQuote` and `Order`.
- If `CarrierAdapter.createShipment()` returns `outcome: 'TIMEOUT'`, the shipment transitions to `BOOKING_UNKNOWN` and records a `ShipmentOperation` with `status: 'UNKNOWN'`. Blind automatic retries are strictly prohibited to prevent duplicate carrier bookings.

---

## 4. Label Generation, Private Storage & Security

- Labels are generated asynchronously via BullMQ (`shahnati-shipment-labels`) when Redis is configured, or synchronously in local dev/test.
- **Production Fail-Closed Rule (`NODE_ENV=production`):**
  - If `REDIS_URL` is missing, label queuing fails closed with `503 ServiceUnavailableException`.
  - If Supabase Storage (`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`) is missing, label upload and signed download fail closed with `503 ServiceUnavailableException`.
- **Private Storage Path:** `merchants/{merchantId}/shipments/{shipmentId}/label.pdf`.
- Labels are never exposed on public buckets. Downloads require authenticated `TenantContext` + `shipments:label` permission and return either a short-lived signed URL (production) or an authenticated stream (`/api/v1/shipments/:id/label/file`, non-production).
- Demo Carrier labels carry a clear `DEMO / SIMULATED — NOT FOR REAL TRANSIT` banner and `isDemo = true`.

---

## 5. Phase 8 Scope Boundaries

Explicitly excluded from Phase 8 (reserved for Phases 9–10):
- Live carrier tracking polling / post-booking transit webhooks (Phase 9).
- Return shipments and reverse logistics (Phase 9).
- COD double-entry financial ledger, carrier payouts, and merchant settlements (Phase 10).
