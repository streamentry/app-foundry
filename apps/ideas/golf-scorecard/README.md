# Golf Scorecard: Parline

**ASO cohort rank 18/20 · 133 · unpublished research MVP.**

Keep hole-by-hole scores for a round and see past rounds.

## Run

```sh
npm ci
npm run idea:start -- golf-scorecard
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, ledger workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Course; Total strokes; Holes; Course par; Date; Note.

**Bespoke build needed before promotion:** Per-hole grid for 1–4 players, putts and fairways, round history. No GPS or handicap claims.

## Market

**Target:** Casual golfers who want a scorecard without GPS paywalls. **Primary keyword:** `golf scorecard` (secondary: `golf score`, `golf score tracker`).
Competition scan score 5.81 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
