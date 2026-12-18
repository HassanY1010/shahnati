# SHAHNATI — Carrier Integration Engine (Phase 6)

## 1. Carrier Adapter Architecture
All shipping providers integrate through the unified `CarrierAdapter` contract (`apps/api/src/modules/carriers/adapters/carrier-adapter.interface.ts`):
- `validateConfiguration(credentials, settings)`
- `testConnection(credentials, settings)`
- `getCapabilities()`
- `normalizeError(error)` -> maps upstream failures to `TRANSIENT | PERMANENT | AUTH | CONFIGURATION | TIMEOUT`
- `normalizeWebhookEvent({ headers, rawBody, payload, webhookSecret })`

`CarrierAdapterRegistry` resolves the right adapter by `carrier.adapterKey` without `if/else` branching in controllers. All outbound adapter calls run through `executeWithCarrierPolicy()` with timeouts and idempotent-only retries (`TRANSIENT` / `TIMEOUT` only).

## 2. Demo Carriers vs Real Carriers
- **Demo Carriers (`DEMO_CARRIER_A`, `DEMO_CARRIER_B`, `DEMO_CARRIER_C`):** Internal simulation adapters (`isDemo = true`). They test configuration validation, error normalization, webhook HMAC verification (`DEMO_CARRIER_A`), and simulated connection checks returning `SIMULATED_READY`. They **never** return `CONNECTED` and **never** contact external shipping companies.
- **Real Carriers (Future):** Implement `CarrierAdapter`, register the new `adapterKey` in `CarrierAdapterRegistry`, seed the `Carrier` + `CarrierCapability` record with `isDemo = false` and `environment = PRODUCTION`, and configure merchant credentials via `CarrierAccount` (encrypted with AES-256-GCM).

## 3. Future Environment Variables
When adding live carrier integrations in future phases, store platform-level API secrets and webhook signing secrets in environment variables (never in Git or Frontend):
- `CARRIER_<CODE>_API_URL`
- `CARRIER_<CODE>_WEBHOOK_SECRET`
- Merchant-specific credentials are encrypted per `CarrierAccount` using `CREDENTIALS_ENCRYPTION_KEY`.

## 4. Phase 6 Scope Boundaries
Implemented in Phase 6: Carrier catalog, Capabilities, Tenant-isolated Carrier Accounts (AES-256-GCM), Execution Policy (timeout/retry/error normalization), Demo Carriers A/B/C, and Webhook ingestion foundation (signature + idempotency).  
Deferred to Phases 7–10: Shipping Rates Engine, Shipment creation/lifecycle, PDF Labels, Tracking, Returns, and COD/Financial Ledger.
