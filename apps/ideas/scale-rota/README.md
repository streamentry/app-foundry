# Reptile Tracker: ScaleRota

**Rank 5/20 · Strong · 105 · unpublished research MVP.**

Terrarium roster, rapid per-animal entries, future QR enclosure labels.

## Run

```sh
npm ci
npm run idea:start -- scale-rota
```

## Current scope

Log feeding, sheds and enclosure care per animal. Shared offline Idea Lab renderer: typed inputs, local CRUD, journal workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Reptile / enclosure; Care date; Care event; Weight (g); Food or feeder; Observation.

## Market and experiment

**Target:** Multi-reptile keepers and breeders.

APPA 2025: 6m US reptile households, 10k ≈0.17%; multi-animal subset unknown. [APPA](https://americanpetproducts.org/news/from-bigger-tanks-to-stronger-bonds-fish-reptile-ownership-evolves-in-2025).

**Competition:** [ScaleNote](https://apps.apple.com/us/app/scalenote/id6762964531), [ReptiCare](https://apps.apple.com/us/app/repticare-track-your-reptiles/id6755394469), [Reptile Tracker](https://apps.apple.com/vn/app/reptile-tracker-pets/id6746460491), [Reptile Registry](https://apps.apple.com/us/app/reptile-registry-care-log/id6760258169).

**Recurring value, GTM and counterargument:** Daily/weekly husbandry; breeders, species forums, care creators. Risk: spreadsheets and specialized breeder tools.

**Test:** 20 keepers with ≥10 animals; ≥50% use ≥3 times/week, ≥25% prepay $20/year. Stop if either fails.

**Release gaps:** QR/bulk logs, charts, inventory, breeding, reminders; no veterinary advice. Overlap reptile-feeding-log.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
