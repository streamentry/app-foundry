# 3D Print Filament: SpoolTally

**Rank 17/20 · Speculative · 117 · unpublished research MVP.**

Physical spool shelf, color and weight labels.

## Run

```sh
npm ci
npm run idea:start -- spool-tally
```

## Current scope

Track spool grams remaining and reorder thresholds. Shared offline Idea Lab renderer: typed inputs, local CRUD, inventory workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Spool ID / name; Material; Color; Grams remaining; Reorder threshold (g); Storage location; Print / drying notes.

## Market and experiment

**Target:** Multi-printer hobbyists and Etsy sellers.

Active English-speaking printer owners denominator unavailable.

**Competition:** [Gyroid](https://apps.apple.com/us/app/gyroid-3d-print-tracker/id6805195681).

**Recurring value, GTM and counterargument:** Material usage and replenishment; print-farm creators and slicer communities. Risk: free/self-hosted tools.

**Test:** Owners with ≥3 printers; ≥20% week-one retention and ≥10% annual payments; stop if either fails.

**Release gaps:** Printer maintenance, integrations, cost and QR; no hardware control. Overlap craft-supply-reorder.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
