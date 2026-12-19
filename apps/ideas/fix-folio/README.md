# Appliance Warranty: FixFolio

**Rank 14/20 · Plausible · 114 · unpublished research MVP.**

Home archive with labels and evidence-first cards.

## Run

```sh
npm ci
npm run idea:start -- fix-folio
```

## Current scope

Record appliance model, repair history and warranty dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Appliance; Warranty or service deadline; Make / model; Record type; Receipt or service reference; Repair or source notes.

## Market and experiment

**Target:** Homeowners with multiple appliances.

Large homeowner TAM, paid intent unproven.

**Competition:** [Homi](https://apps.apple.com/vn/app/homi-warranty-tracker/id6808879019), [ApplianceIQ](https://apps.apple.com/vn/app/applianceiq-home-tracker/id6764036961), [Nestory](https://apps.apple.com/vn/app/nestory-warranty-tracker/id6826665963).

**Recurring value, GTM and counterargument:** Long-lived records and infrequent repairs; repair stores and model SEO. Risk: free apps, receipts and Calendar.

**Test:** 100 owners add ≥3 appliances; ≥5% annual prepayment; stop <5% or consolidate.

**Release gaps:** Label OCR, official recall data, attachments, notifications. No automatic recall monitoring. Overlap warranty-tracker/appliance-maintenance.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
