# E-Bike Service: VoltCare

**Rank 8/20 · Strong · 108 · unpublished research MVP.**

Brand-independent workshop cards; no invented battery-health score.

## Run

```sh
npm ci
npm run idea:start -- volt-care
```

## Current scope

Record battery cycles and component service dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Bike or component; Next service date; Component; Distance (your units); Recorded charge cycles; Make / model; Service notes.

## Market and experiment

**Target:** Daily e-bike commuters and multi-brand owners.

PeopleForBikes estimated nearly 1m US e-bike transactions including DTC/used in 2024, not installed owners. [Source](https://www.peopleforbikes.org/news/e-bike-market-bigger-than-numbers-show).

**Competition:** [E-Bike Maintenance Tracker](https://apps.apple.com/us/app/e-bike-maintenance-tracker/id6780237213), [My E-Bikes](https://apps.apple.com/vn/app/my-e-bikes/id6788622655).

**Recurring value, GTM and counterargument:** Battery/component lifecycle and resale; brand communities and repair dealers. Risk: OEM telemetry and manual friction.

**Test:** 100 commuter owners; ≥15 add bike, ≥5 pay annual; stop <5.

**Release gaps:** Telemetry, mileage reminders, trends; no battery diagnostics. Overlap bike-tyre-pressure.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
