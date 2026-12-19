# Flashcards Offline: Cardwise

**ASO cohort rank 3/20 · 122 · unpublished research MVP.**

Make decks and review due cards on a spaced schedule.

## Run

```sh
npm ci
npm run idea:start -- offline-flashcards
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, flashcard workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Front; Back; Deck.

**Bespoke build needed before promotion:** Spaced-repetition scheduler, decks, CSV import and a due-today review queue.

## Market

**Target:** Students and language learners studying without a signal. **Primary keyword:** `flashcards` (secondary: `flashcard maker`, `spaced repetition`).
Competition scan score 7.03 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
