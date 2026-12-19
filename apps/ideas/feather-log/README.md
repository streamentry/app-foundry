# Parrot Care Log: FeatherLog

**Rank 10/20 · Plausible · 110 · unpublished research MVP.**

Airy field journal with large weigh-in and bird identity.

## Run

```sh
npm ci
npm run idea:start -- feather-log
```

## Current scope

Record bird weights and daily observations. Shared offline Idea Lab renderer: typed inputs, local CRUD, measure workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Bird name; Record date; Weight (g); Activity; Food or behavior.

## Market and experiment

**Target:** Engaged bird and parrot owners.

APPA 2025: 6m US bird households; parrot enthusiast subset unknown. [APPA](https://americanpetproducts.org/news/appa-releases-comprehensive-2025-report-on-bird-small-animal-horse-ownership).

**Competition:** [Bird Tracker](https://apps.apple.com/us/app/bird-tracker-parrot-care/id6756287689), [ParrotKeeper AI](https://apps.apple.com/us/app/parrotkeeper-ai/id6770866978), [Exotic Bird Care](https://apps.apple.com/id/app/exotic-bird-care/id6760437609).

**Recurring value, GTM and counterargument:** Daily weigh-in and long-lived birds; breeders and bird communities. Risk: casual owners don't log.

**Test:** 100 owners; ≥25% week-one logging retention, ≥5% annual prepayment. Stop if either fails.

**Release gaps:** Per-bird chart, vet export and reminders; no diagnostics. Overlap bird-molt-diary.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
