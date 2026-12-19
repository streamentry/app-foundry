# Minesweeper: Quietfield

**ASO cohort rank 17/20 · 132 · unpublished research MVP.**

Play fair minesweeper boards offline and track best times.

## Run

```sh
npm ci
npm run idea:start -- minesweeper
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, session workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Board; Seconds to clear; Date; Note.

**Bespoke build needed before promotion:** Solver-checked no-guess generator, flag and chord gestures, zoom, best times.

## Market

**Target:** Logic-puzzle players who hate forced 50/50 guesses. **Primary keyword:** `minesweeper` (secondary: `minesweeper offline`, `mines puzzle`).
Competition scan score 5.9 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
