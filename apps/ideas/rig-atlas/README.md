# RV Maintenance: RigAtlas

**Rank 2/20 · Strong · 102 · unpublished research MVP.**

Manual-to-maintenance-plan accuracy; road atlas with component and meter cards.

## Run

```sh
npm ci
npm run idea:start -- rig-atlas
```

## Current scope

Record component services and source-linked manual references. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: RV component or job; Next due date; Component; Year / make / model; Meter hours; Odometer (your units); Last serviced; Manual page and notes.

## Market and experiment

**Target:** RV and travel trailer owners.

RVIA 2025: 8.1m US RV households; median 30 use days/year. 10k ≈0.12%. [RVIA](https://www.rvia.org/market-pulse-dashboard).

**Competition:** [RVKeeper](https://apps.apple.com/us/app/rvkeeper-rv-maintenance-app/id6766019916), [Wrench Wise](https://apps.apple.com/us/app/wrench-wise-car-rv-boat/id6760318442), [CampSavvy](https://apps.apple.com/us/app/campsavvy-rv-leveler-trips/id6827559900), [Rigly](https://apps.apple.com/us/app/rv-maintenance-trip-rigly/id6773945621) ($39.99/year), [Coach Garage](https://apps.apple.com/be/app/coach-garage-rv-motorhome/id6822937332) ($19.99 one-time; reported).

**Recurring value, GTM and counterargument:** Calendar, mileage, hours, seasonal and resale history; model-specific SEO, RV repair channels and dealers. Risk: direct competition growing.

**Test:** Source-verified schedules for 20 models; ≥15% activate; ≥5% pay $1.99/mo or $19.99/year. Stop <2% or dealer/OEM substitute solves job.

**Release gaps:** Manual parsing, meter triggers, reminders, seasonal checklists, attachments. Overlap vehicle-service-history.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
