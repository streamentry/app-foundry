# Dice Roller: Rollstone

**ASO cohort rank 11/20 · 128 · unpublished research MVP.**

Roll any dice notation and keep the last results.

## Run

```sh
npm ci
npm run idea:start -- dice-roller
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, ledger workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Dice (e.g. 2d6+3); Result; Game; Note.

**Bespoke build needed before promotion:** Notation parser (NdX+M, advantage), secure random rolls, saved presets and history.

## Market

**Target:** Tabletop and board gamers who lost the dice or need RPG notation. **Primary keyword:** `dice roller` (secondary: `dnd dice`, `rpg dice`).
Competition scan score 6.79 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
