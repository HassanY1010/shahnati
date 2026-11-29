# SHAHNATI (شحنتي) — Engineering Blueprint & Repository Audit

**Document Version:** 1.0.2  
**Phase:** Phase 0 — Repository Audit & Engineering Blueprint (Final Corrected)  
**Target Market:** Saudi Arabia (SAR, `Asia/Riyadh`, Arabic RTL primary / English LTR secondary), extensible to GCC  
**Architecture Style:** Modular Monolith (Next.js + NestJS + Prisma + Supabase PostgreSQL & Storage + BullMQ)

---

## Changelog & Engineering Decisions Changed (`v1.0.1` -> `v1.0.2`)

| Area | Change in `v1.0.2` | Engineering Reason |
| :--- | :--- | :--- |
| **Double-Entry Ledger** | Replaced conflicting global `idempotencyKey` with `@@unique([tenantScopeKey, idempotencyKey])`, added deterministic `accountKey` on `LedgerAccount`, auto-provisioning on Merchant/Carrier creation, PostgreSQL `BEFORE UPDATE OR DELETE` immutability trigger, and `DEFERRABLE` balance constraint. | Eliminates `NULL` uniqueness gaps in PostgreSQL, prevents duplicate ledger accounts, and enforces immutability and balance invariants at the database engine level. |
| **Atomic Wallet Operations** | Specified `SELECT ... FOR UPDATE` row-level locking + `availableBalance >= amount` check for Credit, Debit, Reserve, Release, and COD Settlement, plus concurrent double-debit test scenario. | Prevents race conditions, negative balances, and double-spending under concurrent requests. |
| **Idempotency State Machine** | Defined atomic `INSERT ... ON CONFLICT DO NOTHING` key reservation, non-blocking `409 REQUEST_IN_PROGRESS` (`Retry-After`) with stale-lock lease recovery (`30s`), and `FAILED_RETRYABLE` vs `FAILED_TERMINAL`. | Aligns with PostgreSQL/Prisma transaction semantics without blocking HTTP worker threads or falsely claiming synchronous waiting. |
| **BFF Auth & CSRF** | Split Next.js BFF vs NestJS API responsibilities; added CSRF double-submit + `Origin` verification, in-memory Access Token mutex for concurrent `401` refreshes, and 10s server-side `graceExpiresAt` on `RefreshToken` rotation. | Prevents accidental session revocation when multiple browser tabs refresh simultaneously while preserving Reuse Detection. |
| **Arabic PDF Verification** | Added automated `PDF -> PNG` visual rendering verification in Phase 8 covering Arabic glyph shaping, RTL/BiDi mixed text, Saudi addresses, Code128 Barcode, and QR Code. | Binary `%PDF-` and font dictionary checks alone cannot prove correct Arabic glyph connection or RTL layout. |
| **Tenant Isolation Layers** | Aligned to 8 explicit layers (splitting Reports and Exports) and added BullMQ Job & Export cross-tenant test. | Fixes the 7-vs-8 layer count mismatch and covers async background export isolation. |
| **Financial VAT Example** | Clarified ZATCA 15% VAT Principal Model (`19.00 SAR` ex-VAT + `2.85 SAR` VAT = `21.85 SAR` total) vs Margin-before-VAT (`4.00 SAR`). | Removes ambiguity around VAT tax base on shipping aggregation. |

## Changelog & Engineering Decisions Changed (`v1.0.0` -> `v1.0.1`)

| Area | Change in `v1.0.1` | Engineering Reason |
| :--- | :--- | :--- |
| **Financial Ledger** | Replaced single-table `LedgerEntry` sketch with strict **Double-Entry Accounting** (`LedgerAccount`, `JournalEntry`, `LedgerPosting`) + immutable postings + Reversal Entries + Reconciliation. | Prevents silent balance drift, enforces `SUM(DEBIT) === SUM(CREDIT)`, separates merchant funds from platform revenue/carrier payables/VAT, and guarantees auditability. |
| **Multi-Tenancy** | Added centralized `TenantContext` (`AsyncLocalStorage` / request-scoped), multi-merchant switching via verified `X-Merchant-Id`, and explicit 8-layer enforcement + cross-tenant test spec. | Eliminates reliance on client-passed `merchantId` and closes isolation gaps across BullMQ jobs, exports, storage, reports, and webhooks. |
| **Idempotency** | Scoped `idempotencyKey` per `(merchantId, key)` / `(carrierId, externalEventId)` and added `IdempotencyRecord` state machine (`IN_PROGRESS`, `COMPLETED`, `FAILED`). | Prevents cross-tenant key collisions and handles concurrent requests, retries, and post-commit client timeouts safely. |
| **Tracking Number** | Changed from global `@unique` on `trackingNumber` to `@@unique([carrierId, trackingNumber])` (nullable during `DRAFT`/`PENDING`). | Real-world carriers do not guarantee globally unique tracking numbers across different carriers, and drafts do not yet have tracking numbers. |
| **Auth Across Render** | Adopted **Next.js BFF Same-Origin Auth Proxy** (with `HttpOnly; SameSite=Lax; Secure` cookies) as primary solution for `*.onrender.com` cross-site PSL restriction, plus custom-domain support. | `web.onrender.com` and `api.onrender.com` are cross-site under the `onrender.com` Public Suffix List; cross-site `SameSite=None` cookies are unreliable in modern browsers. |
| **Demo Carriers** | Formalized 12-capability simulation contract + Admin Demo Simulator + BullMQ auto-progression using the exact `CarrierAdapter` interface. | Ensures every shipment lifecycle state, failure, cancellation, and return can be tested end-to-end without faking external APIs. |
| **Arabic PDF Labels** | Replaced bare `pdfkit` with `pdfkit` + `arabic-reshaper` + `bidi-js` + embedded `IBM Plex Sans Arabic` TTF + `bwip-js` + automated PDF verification test. | Bare PDFKit does not shape Arabic glyphs or reorder RTL BiDi text. |
| **Shipping Rates** | Expanded to 11-factor pricing engine with explicit rule precedence and `decimal.js` `ROUND_HALF_UP` server-side math. | Supports Saudi zone/city/district rules, dimensional weight, COD caps, fuel surcharge, VAT, and min/max bounds accurately. |
| **Audit Evidence** | Added verbatim CLI commands and observed outputs from `e:\shahnati`. | Enforces `Evidence > Claims` with zero assumed outputs. |

---

## 1. Repository Audit & Verbatim Evidence (حالة المستودع وأدلة الفحص)

### 1.1 Verbatim Audit Commands & Observed Outputs
Executed on `e:\shahnati` at the start of Phase 0 (before creating `docs/ENGINEERING_BLUEPRINT.md`):

```powershell
PS E:\shahnati> Get-ChildItem -Force e:\shahnati
# (Empty output — 0 files, 0 directories)

PS E:\shahnati> git -C e:\shahnati status
fatal: not a git repository (or any of the parent directories): .git

PS E:\shahnati> node -v
v20.19.6

PS E:\shahnati> npm -v
10.9.8

PS E:\shahnati> pnpm -v
10.33.1

PS E:\shahnati> git --version
git version 2.53.0.windows.2
```

### 1.2 Audit Conclusion
- `e:\shahnati` is a clean greenfield directory with no existing codebase or Git history.
- Node.js `v20.19.6`, npm `10.9.8`, pnpm `10.33.1`, and Git `2.53.0` are installed and verified.
- Note: Docker and PostgreSQL local binaries were not probed/required in Phase 0; Supabase PostgreSQL will serve as the primary database, and Redis connectivity will be configured via `REDIS_URL`.

---

## 2. Proposed Architecture (المعمارية المقترحة)

Shahnati uses a **Modular Monolith** inside a `pnpm` workspace:
- **`apps/api` (NestJS 11 + TypeScript Strict):** Modular backend with Prisma ORM, BullMQ + Redis, Argon2, JWT + Refresh Token Rotation, Swagger/OpenAPI, `nestjs-pino`, `@nestjs/throttler`, `helmet`, and centralized exception handling.
- **`apps/web` (Next.js 15 App Router + React 19 + TypeScript Strict):** Tailwind CSS, customized UI primitives, React Hook Form + Zod, TanStack Query v5, Zustand, Recharts (100% DB-backed), Arabic RTL default (`dir="rtl"`) + English LTR (`dir="ltr"`).
- **`packages/shared`:** Shared enums, error codes, and TypeScript contracts.
- **Supabase:** PostgreSQL (via Prisma `DATABASE_URL` pooler + `DIRECT_URL` migrations) and Private Storage (`shahnati-private`) accessed **exclusively from `apps/api`** via `SUPABASE_SERVICE_ROLE_KEY`.

---

## 3. Financial Ledger — Double-Entry Accounting (النظام المحاسبي مزدوج القيد)

### 3.1 Core Accounting Rules & PostgreSQL Enforcement
1. **Strict Balance Invariant:** Every `JournalEntry` MUST have `SUM(DEBIT) === SUM(CREDIT)` across its `LedgerPosting` rows. Enforced both in `LedgerService` (`decimal.js`) and via a PostgreSQL `CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED` on `ledger_postings` verified at `COMMIT`.
2. **Database-Level Immutability:** Posted `JournalEntry` and `LedgerPosting` rows are **append-only**. A PostgreSQL `BEFORE UPDATE OR DELETE` trigger (`prevent_ledger_mutation()`) installed via Prisma SQL migration raises an exception on any mutation attempt.
3. **Corrections via Reversal Entries:** To correct or refund a posted entry without modifying it, `LedgerService` inserts a **new** `JournalEntry` (`referenceType = 'REVERSAL'`, `reversesEntryId = originalEntry.id` with `@unique` constraint so an entry can only be reversed once) containing exact opposite `DEBIT`/`CREDIT` postings.
4. **Account Separation & Provisioning (`LedgerAccount`):**
   - `MERCHANT_WALLET_LIABILITY:{merchantId}` & `MERCHANT_COD_PENDING:{merchantId}`: Auto-created inside the `Merchant` onboarding `$transaction` alongside `Wallet`.
   - `CARRIER_PAYABLE:{carrierId}`: Auto-created inside the `Carrier` creation `$transaction`.
   - Global Platform Accounts (`PLATFORM_SHIPPING_REVENUE:GLOBAL`, `COD_RECEIVABLE:GLOBAL`, `VAT_PAYABLE:GLOBAL`, `PLATFORM_BANK_CLEARING:GLOBAL`): Seeded idempotently at bootstrap.

### 3.2 Financial Entities & Scoped Uniqueness
- **`LedgerAccount`**: `id`, `accountKey` (`@unique`, e.g. `MERCHANT_WALLET_LIABILITY:{merchantId}`), `code`, `nameAr`, `nameEn`, `category` (`ASSET`, `LIABILITY`, `REVENUE`, `EXPENSE`), `normalBalance` (`DEBIT`, `CREDIT`), `merchantId` (nullable), `carrierId` (nullable). `accountKey` guarantees zero duplicate accounts per Merchant or Carrier.
- **`JournalEntry`**: `id`, `entryNumber` (`@unique`), `tenantScopeKey` (`MERCHANT:{merchantId}` or `PLATFORM:GLOBAL` — never `NULL`), `merchantId` (nullable), `referenceType` (`SHIPMENT`, `RETURN`, `TOPUP`, `SETTLEMENT`, `COD_REMITTANCE`, `REVERSAL`), `referenceId`, `reversesEntryId` (nullable, `@unique`), `description`, `idempotencyKey`, `postedAt` — **`@@unique([tenantScopeKey, idempotencyKey])`** (eliminates global vs scoped key conflicts and PostgreSQL `NULL` uniqueness gaps).
- **`LedgerPosting`**: `id`, `journalEntryId`, `accountId`, `direction` (`DEBIT`, `CREDIT`), `amount` (`Decimal(12,2)` — `CHECK (amount > 0)`), `createdAt`.
- **`Wallet`**: `id`, `merchantId` (`@unique`), `availableBalance` (`Decimal(12,2)` `CHECK (available_balance >= 0)`), `pendingCodBalance` (`Decimal(12,2)` `CHECK (pending_cod_balance >= 0)`), `reservedBalance` (`Decimal(12,2)` `CHECK (reserved_balance >= 0)`), `currency` (`SAR`), `version`.
- **`WalletTransaction`**: `id`, `walletId`, `merchantId`, `journalEntryId` (`@unique` FK), `type`, `direction`, `amount` (`Decimal(12,2)`), `balanceAfter` (`Decimal(12,2)`), `idempotencyKey`, `createdAt` — `@@unique([merchantId, idempotencyKey])`.

### 3.3 Atomic Wallet Operations & Concurrency Control
`Wallet` is a materialized balance projection updated **strictly inside the same `prisma.$transaction`** that inserts the balanced `JournalEntry`, `LedgerPosting`s, and `WalletTransaction`. Every wallet mutation acquires a row-level lock (`SELECT * FROM wallets WHERE merchant_id = $1 FOR UPDATE`) at the start of the transaction:
- **Credit** (Top-up / Refund): `availableBalance += amount`.
- **Debit** (Shipment charge): Checks `availableBalance >= amount` inside the locked row; if insufficient, throws `INSUFFICIENT_BALANCE (422)` and rolls back the entire transaction. Otherwise `availableBalance -= amount`.
- **Reserve** (Settlement payout request): Checks `availableBalance >= amount`; atomically moves `availableBalance -= amount`, `reservedBalance += amount`.
- **Release** (Rejected/cancelled settlement): Checks `reservedBalance >= amount`; atomically moves `reservedBalance -= amount`, `availableBalance += amount`.
- **COD Settlement** (Carrier remits collected COD): Checks `pendingCodBalance >= codAmount`; decrements `pendingCodBalance -= codAmount`, credits `availableBalance += (codAmount - codFee)`, and posts balanced `JournalEntry` (`DEBIT COD_RECEIVABLE`, `CREDIT MERCHANT_WALLET_LIABILITY` + `PLATFORM_SHIPPING_REVENUE`).
- **Failure Handling:** Any error in any step rolls back the PostgreSQL transaction completely (zero partial ledger/wallet state).
- **Concurrent Double-Debit Test Scenario:** Wallet has `100.00 SAR`. Two concurrent requests each attempt to debit `60.00 SAR`. `SELECT ... FOR UPDATE` serializes them: Request 1 commits (`availableBalance = 40.00 SAR`, 1 `JournalEntry`, 1 `WalletTransaction`); Request 2 reads `40.00 SAR < 60.00 SAR`, fails with `422 INSUFFICIENT_BALANCE`, and rolls back.
- **Reconciliation:** `FinanceReconciliationService` verifies `Wallet.availableBalance === SUM(CREDIT) - SUM(DEBIT)` on `MERCHANT_WALLET_LIABILITY:{merchantId}`.

### 3.4 Worked Financial VAT Example (Carrier Cost = `15.00 SAR`, Merchant Price = `19.00 SAR` ex-VAT)
Shahnati adopts the **Principal Aggregator Model** (all merchant prices quoted ex-VAT; **15% ZATCA VAT** added on the total taxable shipping price):
- **Carrier Cost (ex-VAT):** `15.00 SAR`
- **Merchant Price (ex-VAT):** `19.00 SAR`
- **Platform Margin (before VAT):** `4.00 SAR` (`19.00 - 15.00`)
- **Output VAT (15% on `19.00 SAR`):** `2.85 SAR`
- **Total Collected from Merchant Wallet:** `21.85 SAR` (`19.00 + 2.85`)
*(Note: If Carrier invoices Shahnati with 15% VAT separately, input VAT is recorded on carrier invoice settlement in `VAT_RECEIVABLE`; for Demo Carriers, cost is treated as `15.00 SAR` net).*

| Account | Direction | Amount (SAR) | Effect |
| :--- | :--- | :--- | :--- |
| `MERCHANT_WALLET_LIABILITY:{merchantId}` | **DEBIT** | `21.85` | Deducts total (`19.00 + 2.85 VAT`) from merchant wallet |
| `CARRIER_PAYABLE:{carrierId}` | **CREDIT** | `15.00` | Records payable owed to carrier |
| `PLATFORM_SHIPPING_REVENUE:GLOBAL` | **CREDIT** | `4.00` | Records platform margin (before VAT) |
| `VAT_PAYABLE:GLOBAL` | **CREDIT** | `2.85` | Records 15% ZATCA output VAT liability |
| **Totals** | **DEBIT = CREDIT** | **`21.85` = `21.85`** | **Balanced Journal Entry** |

---

## 4. Multi-Tenancy Security (عزل البيانات والأمان متعدد المستأجرين)

### 4.1 Centralized `TenantContext` & Multi-Merchant Users
- **Source of Truth:** `merchantId` is **never** trusted from request body, query params, or URL params for merchant-scoped operations.
- **Resolution Flow:**
  1. `JwtAuthGuard` verifies the Access Token (`userId`, `roles`).
  2. `TenantGuard` reads optional `X-Merchant-Id` header (for users belonging to multiple merchants).
  3. Server queries `MerchantMember` (`WHERE userId = :userId AND status = 'ACTIVE'`).
     - If `X-Merchant-Id` is provided: verifies membership exists for that exact `merchantId`; otherwise throws `403 Forbidden`.
     - If omitted: uses the user's sole active membership; if the user has >1 active memberships, throws `400 Bad Request (MERCHANT_CONTEXT_REQUIRED)`.
  4. Stores `{ userId, merchantId, memberRoleId, permissions }` in a request-scoped `TenantContext` (`AsyncLocalStorage` / NestJS `REQUEST` provider).

### 4.2 Isolation Enforcement Across All 8 Layers
1. **REST APIs:** `TenantGuard` + `PermissionsGuard` on all `/merchant/*` routes.
2. **Prisma Queries:** Tenant-scoped services always use `where: { id, merchantId: tenant.merchantId }` (`findFirst` instead of `findUnique` by `id` alone).
3. **Background Jobs (BullMQ):** Every job payload includes `{ merchantId, actorUserId }`. Processors re-validate `merchantId` ownership before mutating DB or Storage.
4. **File Storage (Supabase):** Private bucket paths are strictly `merchants/{merchantId}/shipments/{shipmentId}/labels/{file}.pdf`. Signed URLs are issued only after verifying `shipment.merchantId === tenant.merchantId`.
5. **Reports:** All merchant report aggregation queries enforce `WHERE merchant_id = tenant.merchantId`.
6. **Exports:** Async export jobs scope queries to `tenant.merchantId` and write output files strictly under `merchants/{merchantId}/exports/{exportId}.csv`.
7. **Private & Public Tracking:** Private tracking enforces `merchantId`. Public tracking (`/api/v1/tracking/public/:trackingNumber`) strips all PII (no full name, phone, street address, or financial amounts) and is rate-limited.
8. **Webhooks:** Carrier webhooks verify HMAC/provider signature, locate `Shipment` by `(carrierId, trackingNumber)` or `carrierReference`, and derive `merchantId` from the DB record.

### 4.3 Cross-Tenant Access Test Suite
Mandatory integration tests in `apps/api/test/tenant-isolation.e2e-spec.ts`:
- Merchant A tries to `GET / PATCH / DELETE` Merchant B's `Order`, `Shipment`, `ReturnRequest`, `Store`, `Wallet`, `Invoice`, and `ShipmentLabel` signed URL -> must return `403` or `404` with zero data leakage.
- Multi-merchant user passing `X-Merchant-Id` of a merchant they do NOT belong to -> must return `403`.
- **Background Job & Export Isolation Test:** Merchant A triggers an async shipment/financial export job; assert the BullMQ processor only exports rows where `merchantId === merchantA.id`, stores the file under `merchants/{merchantA.id}/exports/...`, and Merchant B requesting a signed download URL for that export ID receives `403`/`404`.

---

## 5. Idempotency Design (منع التكرار ومعالجة التزامن)

### 5.1 Scoped Unique Constraints
| Operation | Unique Constraint |
| :--- | :--- |
| **Create Shipment** | `@@unique([merchantId, idempotencyKey])` on `Shipment` |
| **Create Order** | `@@unique([merchantId, idempotencyKey])` + `@@unique([merchantId, orderNumber])` on `Order` |
| **Financial Transactions** | `@@unique([merchantId, idempotencyKey])` on `WalletTransaction`; `idempotencyKey` unique on `JournalEntry` |
| **Webhook Processing** | `@@unique([carrierId, externalEventId])` on `WebhookEvent` |
| **Settlements** | `@@unique([merchantId, idempotencyKey])` on `Settlement` |

### 5.2 `IdempotencyRecord` State Machine & Transaction Boundaries
Table `IdempotencyRecord`: `id`, `tenantScopeKey` (`MERCHANT:{merchantId}` | `CARRIER:{carrierId}` | `PLATFORM:GLOBAL`), `scope`, `key`, `requestHash` (SHA-256 of canonical body), `status` (`IN_PROGRESS`, `COMPLETED`, `FAILED_RETRYABLE`, `FAILED_TERMINAL`), `lockedAt`, `responseStatus`, `responseBody` (JSONB), `expiresAt` — `@@unique([tenantScopeKey, scope, key])`.

1. **Key Reservation (Short Atomic Step):** Execute `INSERT INTO idempotency_records (...) VALUES (..., 'IN_PROGRESS', NOW()) ON CONFLICT (tenant_scope_key, scope, key) DO NOTHING RETURNING *`.
   - If a row is returned, this request owns the lock and proceeds to Step 2.
   - If no row is returned, read the existing record:
     - **`COMPLETED`:** If `requestHash` matches, return cached `responseStatus` + `responseBody`. If `requestHash` differs, return `422 Unprocessable Entity (IDEMPOTENCY_KEY_PAYLOAD_MISMATCH)`.
     - **`IN_PROGRESS`:** Non-blocking fast-fail: if `lockedAt` is within the 30s lease, immediately return `409 Conflict (REQUEST_IN_PROGRESS)` with `Retry-After: 2` (so HTTP workers do not block waiting on locks). If `lockedAt` is stale (`>= 30s`, e.g., crashed worker), atomically reclaim via `UPDATE ... WHERE status = 'IN_PROGRESS' AND locked_at < NOW() - INTERVAL '30 seconds'`.
     - **`FAILED_RETRYABLE`:** Atomically transition back to `IN_PROGRESS` (`WHERE status = 'FAILED_RETRYABLE'`) and retry.
     - **`FAILED_TERMINAL`:** Return cached `4xx` response if `requestHash` matches (`422` if mismatch).
2. **Execution & Commit (Business `$transaction`):** Execute the business operation + `JournalEntry` + `Wallet` + update `IdempotencyRecord` to `COMPLETED` (`responseStatus`, `responseBody`) **inside the same Prisma `$transaction`**.
   - **Client timeout after commit:** Because `COMPLETED` commits atomically with the business data, a client retry with the same `Idempotency-Key` receives the original `200/201` response without re-execution.
   - **Business failure / rollback:** If Step 2 throws, the business `$transaction` rolls back completely, and a `catch` handler marks `IdempotencyRecord` as `FAILED_TERMINAL` (for `4xx` like `INSUFFICIENT_BALANCE` or validation) or `FAILED_RETRYABLE` (for `5xx`/transient DB/network errors).

---

## 6. Tracking Number Uniqueness (تفرّد أرقام التتبع)

- `Shipment.trackingNumber` is **nullable** (for `DRAFT` / `PENDING` shipments before carrier submission) and uses a **composite unique constraint**:
  `@@unique([carrierId, trackingNumber])`
- `Shipment.carrierReference` is indexed with `@@index([carrierId, carrierReference])`.
- This guarantees uniqueness per carrier while allowing multiple `DRAFT` shipments with `NULL` tracking numbers and preventing collisions if two different carriers use similar numbering formats.
- Public tracking lookup checks `trackingNumber` (with optional `?carrier=CODE` disambiguation if multiple carriers ever match).

---

## 7. Authentication Across Render Services (المصادقة عبر خدمات Render)

### 7.1 The `*.onrender.com` Cross-Site Constraint
On Render, `shahnati-web.onrender.com` and `shahnati-api.onrender.com` are **cross-site** because `onrender.com` is on the Public Suffix List (browsers do not share cookies across subdomains of `onrender.com`, and modern browsers increasingly block `SameSite=None` third-party cookies).

### 7.2 Architectural Solution: Next.js BFF Auth Proxy & Clear Responsibility Split
1. **Next.js BFF (`apps/web`) Responsibilities:**
   - Exposes `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/csrf` Route Handlers forwarding server-to-server to `apps/api`.
   - **Refresh Token Cookie:** Sets `shahnati_rt` as a **First-Party `HttpOnly; SameSite=Lax; Secure; Path=/api/auth`** cookie on the frontend origin (works reliably on `*.onrender.com` and custom domains).
   - **CSRF Issuance & Verification:** Issues a cryptographically random `csrfToken` in `shahnati_csrf` cookie (`SameSite=Lax; Secure`) and returns it to the client; on `/api/auth/refresh` and `/api/auth/logout`, verifies `Origin`/`Referer` matches `APP_ORIGIN` AND `X-CSRF-Token` header matches `shahnati_csrf` via timing-safe comparison.
   - **Frontend Access Token Lifecycle:** Held **only in memory** (Zustand store, never `localStorage`). On app boot/reload, calls `/api/auth/refresh` silently. On `401` from `apps/api`, `api-client.ts` uses a **single in-flight `refreshPromise` mutex** so concurrent API calls share one `/api/auth/refresh` request and replay with the new token.
2. **NestJS API (`apps/api`) Responsibilities:**
   - Verifies credentials (Argon2), issues short-lived Access Token (15m JWT) + opaque Refresh Token (`tokenHash` SHA-256, `familyId`, `expiresAt`, `revokedAt`, `graceExpiresAt`).
   - **Refresh Token Rotation & Concurrent Tab Protection:** `/auth/refresh` acquires `SELECT ... FOR UPDATE` on the `RefreshToken` row, marks it `revokedAt = NOW()`, sets `graceExpiresAt = NOW() + 10 seconds`, and issues a new token in the same `familyId`.
   - **Grace Window vs Reuse Detection:** If a revoked token is presented **within `graceExpiresAt`** (legitimate concurrent browser tabs), the API rejects the duplicate refresh with `409/401` **without revoking `familyId`**. If a revoked token is presented **after `graceExpiresAt`**, the API immediately revokes the **entire `familyId`**, logs `SECURITY_TOKEN_REUSE` in `AuditLog`, and forces re-login.
   - **Logout:** Revokes the active `familyId` (or all families on `/auth/logout-all`), and BFF clears `shahnati_rt` and `shahnati_csrf` cookies.

---

## 8. Demo Carrier Simulation (محاكاة شركات الشحن التجريبية)

All three demo providers (`DEMO_CARRIER_A` Express, `DEMO_CARRIER_B` Standard, `DEMO_CARRIER_C` Economy) are clearly flagged `isDemo = true` and implement the exact **`CarrierAdapter`** interface:
`getRates()`, `createShipment()`, `cancelShipment()`, `getTracking()`, `generateLabel()`, `validateAddress()`, `getServices()`.

### 8.1 Supported Simulation Capabilities
Every demo carrier supports end-to-end testing of:
1. **Rate Calculation** (distinct zone/city/weight/COD rules).
2. **Shipment Creation** & unique `SHN-{A|B|C}-{timestamp/seq}` **Tracking Number** generation.
3. **Label Generation** (returns carrier metadata + barcode payload for `LabelsModule`).
4. **Full Lifecycle & Tracking Updates:** `PICKUP_SCHEDULED` -> `PICKED_UP` -> `IN_TRANSIT` -> `OUT_FOR_DELIVERY` -> `DELIVERED` or `DELIVERY_FAILED`.
5. **Cancellation** (valid before `PICKED_UP`, triggers financial reversal).
6. **Return** (`RETURN_REQUESTED` -> `RETURNED`, creates return shipment & tracking).

### 8.2 Admin Control & Event Generation
- **Manual Admin Simulator:** Admin Dashboard includes a clearly labeled **Demo Carrier Simulator** panel (active only for `isDemo = true` carriers) to advance a shipment to the next valid state, trigger `DELIVERY_FAILED`, or dispatch a signed simulated webhook through `WebhooksModule`.
- **Optional Auto-Progression:** Configurable via `SystemSetting` using BullMQ delayed jobs to simulate realistic transit events during demos.

---

## 9. Arabic PDF Labels (بوالص الشحن العربية PDF)

- **Why not bare PDFKit:** PDFKit does not perform Arabic contextual glyph shaping or BiDi RTL reordering.
- **Proven Stack:**
  - `pdfkit` (lightweight, ~15MB RAM, safe for Render Web Services)
  - `arabic-reshaper` (contextual Arabic letter shaping) + `bidi-js` (Unicode Bidirectional reordering)
  - Embedded **`IBM Plex Sans Arabic`** `.ttf` font file bundled in `apps/api/assets/fonts/`
  - `bwip-js` for **Code128 Barcode** (tracking number) and **QR Code** (public tracking URL + shipment reference)
- **Storage & Delivery:** Saved to Supabase private bucket `shahnati-private` at `merchants/{merchantId}/shipments/{shipmentId}/labels/{trackingNumber}.pdf` and downloaded via short-lived Signed URL (60–300s).
- **Mandatory Acceptance & Automated Visual Verification (Phase 8):**
  - Binary `%PDF-` and font dictionary checks alone are **not** accepted as proof of Arabic rendering.
  - **Executable Test Pipeline:** Generate a 4x6" PDF label containing Arabic customer names, Saudi addresses (`الرياض، حي العليا، طريق الملك فهد`), mixed BiDi text (`Riyadh 12211 - +966 50 123 4567`), **Code128 Barcode**, and **QR Code**.
  - **Automated Visual Render + Decode:** Render the generated PDF to PNG (via `pdftoppm` / `pdf-to-img` or headless Chromium in test) and verify: (a) embedded `IBM Plex Sans Arabic` font metrics, (b) non-blank rendered regions for Arabic text, Barcode, and QR Code, (c) QR/Barcode payload decodability from the rendered output, and (d) visual inspection of the PNG artifact for proper Arabic letter connection, shaping, and RTL alignment.

---

## 10. Shipping Rates Engine (محرك تسعير الشحن)

### 10.1 Supported Pricing Factors (100% Server-Side, `decimal.js` `ROUND_HALF_UP`)
1. **Origin & Destination Zones** (Saudi regions: Central, Western, Eastern, Northern, Southern, plus Intra-City).
2. **City & District Rules** (e.g., Riyadh -> Jeddah, or specific remote districts).
3. **Weight Brackets** (e.g., up to `5 kg` base weight).
4. **Additional Weight** (`extraKgPrice` per kg or fraction above base weight).
5. **Dimensional Weight** (`ceil((L * W * H) / 5000)`, chargeable weight = `max(actualWeightKg, dimensionalWeightKg)`).
6. **COD Fees** (`codFeeFlat + (codAmount * codFeePercent)`, bounded by min/max COD fee).
7. **Fuel Surcharge** (`fuelSurchargePercent` applied to base + extra weight charge).
8. **Additional Services** (e.g., insurance %, fragile handling flat fee).
9. **Merchant Markup** (platform markup per `Merchant` or `SubscriptionPlan`: `FLAT` or `PERCENT`).
10. **VAT Configuration** (`SystemSetting` e.g., `15%` SAR VAT).
11. **Minimum & Maximum Charges** (`minCharge` floor and `maxCharge` ceiling).

### 10.2 Rule Precedence
`Merchant-Specific City/District Rule` > `Carrier City/District Rule` > `Carrier Zone-to-Zone Rule` > `Carrier Wildcard (*) Fallback Rule`.
Zero pricing tables or calculations exist in the Frontend.

---

## 11. Execution Roadmap & Acceptance Criteria

- **Phases 1–14** remain as structured in `v1.0.0`, with Phase 8 incorporating Arabic PDF verification, Phase 10 incorporating the Double-Entry Ledger & Reconciliation tests, and Phase 3 incorporating Cross-Tenant Isolation & BFF Auth Proxy tests.
- **Final Acceptance Criteria:** All 25 criteria from the Master Engineering Prompt must pass with verifiable test/runtime evidence before declaring completion.
