# Chess Clock: Duelclock

**ASO cohort rank 15/20 · 131 · unpublished research MVP.**

Run a two-player clock with increments and keep results.

## Run

```sh
npm ci
npm run idea:start -- game-clock
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, session workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Game; Minutes played; Result; Date; Note.

**Bespoke build needed before promotion:** Split-screen clock with Fischer and delay increments, multi-player rotation, keep-awake.

## Market

**Target:** Chess and board-game players who need a fair turn clock. **Primary keyword:** `chess clock` (secondary: `game timer`, `board game timer`).
Competition scan score 9.52 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
