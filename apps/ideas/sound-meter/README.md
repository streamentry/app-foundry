# Sound Meter: Hushgauge

**ASO cohort rank 12/20 · 129 · unpublished research MVP.**

Read approximate loudness and keep dated readings.

## Run

```sh
npm ci
npm run idea:start -- sound-meter
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, measure workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Place; Reading (dB, uncalibrated); Date; Note.

**Bespoke build needed before promotion:** Live microphone level with peak and average, permission at point of need, no recording kept. Not a certified meter.

## Market

**Target:** Neighbours, parents and workers checking how loud a place is. **Primary keyword:** `sound meter` (secondary: `sound meter`, `noise meter`).
Competition scan score 6.32 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
