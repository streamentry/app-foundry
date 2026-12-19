# Workout Log: Setbook

**ASO cohort rank 19/20 · 134 · unpublished research MVP.**

Log sets, reps and weight in the gym and see progress.

## Run

```sh
npm ci
npm run idea:start -- gym-workout-log
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, ledger workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Exercise; Weight; Reps; Sets; Date.

**Bespoke build needed before promotion:** Templates, steppers that prefill last session, rest timer, per-exercise progress chart.

## Market

**Target:** Lifters who want fast set logging without an account. **Primary keyword:** `gym workout log` (secondary: `workout tracker`, `lifting log`).
Competition scan score 5.85 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
