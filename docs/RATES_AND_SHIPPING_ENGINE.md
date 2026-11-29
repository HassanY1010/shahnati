# SHAHNATI — Rates & Shipping Engine (Phase 7)

## 1. Architecture
`RatesService` aggregates quotes across active carriers via `CarrierAdapter.getRates(request)` wrapped in `executeWithCarrierPolicy` (timeout + idempotent retry). Single-carrier failures are isolated into `failedCarriers` without failing quotes from healthy carriers.

## 2. Weight & Volumetric Policy
- **Volumetric Weight:** `(Length_cm × Width_cm × Height_cm) / volumetricDivisor` (configurable per `ShippingService`: e.g. `5000` for Demo A & C, `6000` for Demo B).
- **Chargeable Weight:** `max(actualWeightKg, volumetricWeightKg, minChargeableWeightKg)` rounded to 3 decimal places (`ROUND_HALF_UP`).

## 3. Pricing, VAT & Rounding (`decimal.js`, `ROUND_HALF_UP`)
- Carrier subtotal = `basePrice + additionalCharges` (extra weight + remote area + COD fee + fuel surcharge).
- Platform markup (`ShippingPricingConfig`): `FLAT` SAR or `PERCENT` of carrier subtotal.
- **VAT:** Applied at `vatPercent` (default `15.00%` ZATCA) on all `taxable === true` `ShippingQuoteItem`s + platform markup.
- All monetary outputs are rounded to 2 decimal places (`ROUND_HALF_UP`) and persisted in `ShippingQuote` + `ShippingQuoteItem`s so historical quotes never change retroactively when rules are edited.

## 4. Demo Rates vs Real Carrier Rates
- Demo Carriers (`DEMO_CARRIER_A`, `DEMO_CARRIER_B`, `DEMO_CARRIER_C`) always return `source = 'DEMO_SIMULATED'` and `isDemo = true`.
- Real carriers added in future phases implement `CarrierAdapter.getRates()` and return `source = 'CARRIER_API'` or `'RATE_CARD'` with `isDemo = false`.

## 5. Phase 7 Scope Boundary
Phase 7 covers rate calculation, comparison, zones, rate cards, and quote storage/expiration. Shipment booking, PDF labels, tracking, returns, and COD ledger settlements belong to Phases 8–10.
