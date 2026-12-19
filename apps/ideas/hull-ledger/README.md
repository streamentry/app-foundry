# Boat Maintenance: HullLedger

**Rank 3/20 · Strong · 103 · unpublished research MVP.**

Nautical chart and launch-preparation ledger, not safety certification.

## Run

```sh
npm ci
npm run idea:start -- hull-ledger
```

## Current scope

Record vessel service and equipment expiry dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Vessel or equipment task; Next due date; Category; Vessel / engine model; Engine hours; Last checked; Manual or inspection reference.

## Market and experiment

**Target:** Recreational boat and yacht owners.

USCG 2025: 11.63m registered recreational vessels, 10.84m mechanically propelled; 10k <0.1% registrations, not unique owners. [USCG p.83](https://www.uscgboating.org/library/accident-statistics/Recreational-Boating-Statistics-2025.pdf#page=83).

**Competition:** [Boat Care](https://apps.apple.com/us/app/boat-care-fuel-service-log/id6762068154) ($4.99 one-time reported), [BoatMatey](https://apps.apple.com/us/app/boatmatey-boat-maintenance/id6758239609).

**Recurring value, GTM and counterargument:** Engine-hour and seasonal upkeep; marinas, marine mechanics, model clubs. Risk: spring commissioning churn.

**Test:** 30 owners via marina/mechanic partners; concierge schedules; ≥6 pay $20/year; stop <3.

**Release gaps:** Verified schedules, run-hour triggers, reminders and PDF; no guarantee of seaworthiness.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
