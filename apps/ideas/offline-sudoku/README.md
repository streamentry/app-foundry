# Sudoku Offline: Gridwell

**ASO cohort rank 1/20 · 121 · unpublished research MVP.**

Play original sudoku offline and keep a solve history.

## Run

```sh
npm ci
npm run idea:start -- offline-sudoku
```

## Current scope (bespoke, not the shared renderer)

Playable offline sudoku, promoted from the Idea Lab record renderer:

- Seeded generator: a random full grid, then cells removed only while the puzzle keeps **exactly one solution** (checked by a backtracking solver). Easy 40, Medium 33, Hard 28, Expert ~24 givens.
- Daily puzzle from the local date (same puzzle for everyone on that day, generated on the device).
- Pencil notes, erase, undo (300 steps), hint (reveals one correct digit and counts hints), mistake count, per-digit remaining counts, auto-cleared peer notes.
- Pointer-clock timer that runs only while the app is in front and unpaused; leaving the app or tapping pause stops the clock and locks the board, and Resume brings it back. Body text, pencil marks and controls stay readable in both themes (WCAG AA contrast test).
- Native confirmation before a new puzzle replaces progress; undo, erase and hints never overwrite an unrelated puzzle.
- Two-row 1–9 keypad sized for comfortable thumb taps, with 44pt/48dp icon and tool controls.
- Completion card with time, mistakes, hints and best time per difficulty; separate Solve history screen with totals, per-difficulty best/average and recent solves.
- Game and solve history saved locally (`expo-sqlite/kv-store`); a corrupt saved game is ignored and preserved under a separate key, not silently overwritten. Older records without a hint count stay readable as zero hints.
- Original Gridwell app icon (3×3 ink grid, blue-pencil 3) in `assets/icon.svg` and PNG exports.
- Light haptics on selection changes and solved puzzles; no ads, account, tracking or purchases. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in the "Your data" section of Solve history.

Domain: [src/domain.ts](src/domain.ts) · tests: [tests/domain.test.mjs](tests/domain.test.mjs), [tests/theme.test.mjs](tests/theme.test.mjs) (`npm test -w @foundry/idea-offline-sudoku`).

**Not done yet:** simulator and device runs and screenshots, Auto-check/hide-mistakes settings, separate stats reset, widget, App Store listing screenshots, Android device check, and performance budgets measured on signed builds.

## Market

**Target:** Puzzle players who want sudoku without Wi-Fi or ads. **Primary keyword:** `sudoku offline` (secondary: `sudoku no wifi`, `daily sudoku`).
Competition scan score 6.65 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
