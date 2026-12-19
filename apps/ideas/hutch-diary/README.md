# Rabbit & Guinea Pig: HutchLog

**Rank 13/20 · Plausible · 113 · unpublished research MVP.**

Animal-centered companion cards and weight-first entry.

## Run

```sh
npm ci
npm run idea:start -- hutch-diary
```

## Current scope

Record small-pet weight and daily care. Shared offline Idea Lab renderer: typed inputs, local CRUD, measure workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Pet name; Date; Species; Weight (g); Care activity; Care notes.

## Market and experiment

**Target:** Multi-rabbit/guinea-pig households.

APPA 2025: 6m small-animal US households; rabbit/guinea-pig subset unknown. [APPA](https://americanpetproducts.org/news/appa-releases-comprehensive-2025-report-on-bird-small-animal-horse-ownership).

**Competition:** [Wheeky](https://apps.apple.com/vg/app/wheeky-piggy-planner/id6804232574).

**Recurring value, GTM and counterargument:** Regular care; rescues and species groups. Risk: free generic reminders.

**Test:** 100 engaged multi-pet owners; ≥5 annual prepayments; stop <5.

**Release gaps:** Species-specific workflows, charts, handoff; no clinical advice. Overlap pet-weight-record.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
