# Horse Care Log: HoofDay

**Rank 7/20 · Strong · 107 · unpublished research MVP.**

Equestrian notebook and individual care timelines.

## Run

```sh
npm ci
npm run idea:start -- hoof-day
```

## Current scope

Record farrier visits, care appointments and horse history. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Horse name; Next care date; Care type; Last visit; Provider; Owner or vet instructions.

## Market and experiment

**Target:** Private owners with one to five horses.

APPA 2025: 2m US horse households; 2024: 55% own ≥2 horses. 10k ≈0.5%. [APPA 2025](https://americanpetproducts.org/news/appa-releases-comprehensive-2025-report-on-bird-small-animal-horse-ownership) · [APPA 2024](https://americanpetproducts.org/news/the-american-pet-products-association-appa-releases-2024-bird-small-animal-horse-owner-insight-report).

**Competition:** [EquiSentry](https://apps.apple.com/us/app/equisentry/id6803513588), [Equestrian](https://apps.apple.com/us/app/equestrian-horse-care-log/id6780118469).

**Recurring value, GTM and counterargument:** Care cycles; barns, farriers and horse groups. Risk: premium competitors and support.

**Test:** 20 owners; concierge calendar migration; ≥5 pay $20/year; stop <5.

**Release gaps:** Per-horse profiles, notifications, export, shared care; no prescribed medical schedule. Overlap horse-farrier-log.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
