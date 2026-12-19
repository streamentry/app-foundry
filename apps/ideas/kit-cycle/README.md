# Emergency Kit: KitCycle

**Rank 15/20 · Plausible · 115 · unpublished research MVP.**

Inventory crate view, earliest expiry first, neutral language.

## Run

```sh
npm ci
npm run idea:start -- kit-cycle
```

## Current scope

Record kit quantities, expiration and review dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Supply item; Expiry or review date; Kit / location; Quantity; Unit; Condition; Replacement notes.

## Market and experiment

**Target:** Preparedness-oriented households.

Recurring willingness-to-pay and eligible denominator unknown.

**Competition:** [Burrow](https://apps.apple.com/vn/app/burrow-supply-expiry-tracker/id6744749251), [Abrigo](https://apps.apple.com/vn/app/abrigo-emergency-kit-go-bag/id6833717512), [Kigen](https://apps.apple.com/vn/app/kigen-expiry-date-tracker/id6804410878).

**Recurring value, GTM and counterargument:** Quarterly rotation; preparedness groups and retailers. Risk: one-time checklist sufficient.

**Test:** 100 prospects; ≥30% quarterly-review intent, ≥5% annual prepayment; stop <5%.

**Release gaps:** Batch rotation, barcode, sourced quantities and reminders; no readiness guarantee.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
