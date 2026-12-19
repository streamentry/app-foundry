# Aquarium Log: ReefJournal

**Rank 6/20 · Strong · 106 · unpublished research MVP.**

Tank tiles and scientific numeric-reading timeline.

## Run

```sh
npm ci
npm run idea:start -- reef-journal
```

## Current scope

Record dated water tests and tank observations. Shared offline Idea Lab renderer: typed inputs, local CRUD, measure workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Tank name; Test date; pH; Temperature (°C); Ammonia (ppm); Nitrite (ppm); Nitrate (ppm); Salinity (ppt); Water change or test notes.

## Market and experiment

**Target:** Reef and planted-tank enthusiasts.

APPA 2025: 10m freshwater and 2m saltwater US households, overlapping; enthusiast subset unknown. [APPA](https://americanpetproducts.org/news/from-bigger-tanks-to-stronger-bonds-fish-reptile-ownership-evolves-in-2025).

**Competition:** [AquaTrack](https://apps.apple.com/us/app/aquatrack-aquarium-tracker/id6757683461), [Aquarium Tracker](https://apps.apple.com/vn/app/aquarium-tracker-water-log/id6836791159).

**Recurring value, GTM and counterargument:** Recurring tests and maintenance; reef forums, aquarium stores, test-log templates. Risk: abandoned logging habit and free OEM apps.

**Test:** 50 hobbyists; ≥30% seven-day logging retention, ≥10% annual-prepay intent; require actual payment before promotion.

**Release gaps:** Per-tank charts, dosing history and reminders; no dosing or safety advice. Overlap aquarium-water-parameters.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
