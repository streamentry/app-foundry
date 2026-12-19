# Passport Expiry: TripDocket

**Rank 9/20 · Plausible · 109 · unpublished research MVP.**

Privacy-first family renewal wallet, no document images or IDs.

## Run

```sh
npm ci
npm run idea:start -- trip-docket
```

## Current scope

Record household expiry dates without passport numbers. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Person nickname; Expiry date; Document type; Issuing country or authority; Renewal steps (no document numbers).

## Market and experiment

**Target:** Expat and frequent-traveler families.

Reliable multi-document traveler denominator unavailable.

**Competition:** [FlyID](https://apps.apple.com/vn/app/flyid/id6759621564), [PassportAlert](https://apps.apple.com/us/app/passportalert-visa-expiry/id6782294746).

**Recurring value, GTM and counterargument:** Household deadlines; expat groups, relocation referrals. Risk: low frequency, privacy, free Calendar.

**Test:** 100 qualified travelers; ≥7 annual prepayments; stop <7 or test one-time pricing.

**Release gaps:** Opt-in reminders, family sync, sourced rules; no visa eligibility claim. Overlap passport-expiry-family.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
