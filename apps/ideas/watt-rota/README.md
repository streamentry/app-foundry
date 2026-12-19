# Generator Log: WattRota

**Rank 20/20 · Speculative · 120 · unpublished research MVP.**

Workshop meter and service ledger, not readiness certification.

## Run

```sh
npm ci
npm run idea:start -- watt-rota
```

## Current scope

Record meter readings and service dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Generator or service job; Next due date; Service type; Recorded run hours; Make / model; Last service; Manual / technician notes.

## Market and experiment

**Target:** Standby or portable generator owners.

Standalone market unknown; probably rural-home feature.

**Competition:** [Rural Home](https://apps.apple.com/vn/app/rural-home-systems-tracker/id6782223468), [PumpRemind](https://apps.apple.com/us/app/pumpremind/id6774914149).

**Recurring value, GTM and counterargument:** Run hours and seasonal care; generator dealers, model SEO. Risk: too narrow and bundled.

**Test:** 100 owners through dealer; ≥5 annual payments and distinct dealer channel; otherwise fold into Acrefolio.

**Release gaps:** Verified manual intervals, meter reminders; no control or safety-readiness guarantee. Overlap Acrefolio.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
