# Gridwell — design brief

**Store title:** Sudoku Offline: Gridwell · **Bundle:** `app.runlumi.tiniapps.gridwell` · free, offline, no account.
Origin: ASO cohort rank 1 (`docs/research/2026-12-13-offline-aso-top20.md`), keyword `sudoku offline`.

## Audience and accessibility

Adults and older children who play number-logic puzzles in short sessions, often without a signal (commutes,
flights). Many play one-handed and many are over 50: large tap targets, high-contrast digits, Dynamic Type for
all text outside the grid, VoiceOver/TalkBack labels for every square ("Row 3, column 5, 7, entered").

## Job and success

Open the app and be solving within two seconds. Success: a puzzle finished by logic alone, the game never
lost, and nothing (ads, prompts, network) between the player and the grid.

## Thesis

**Pencil on newsprint.** Warm paper, graphite givens, blue-pencil entries, a red-pencil mistake mark. The board
is the whole product; everything else steps back. Competitors lead with ads, coins, themes and streak pressure;
Gridwell leads with quiet.

## Information architecture and primary interaction

One screen: header (difficulty, timer, mistakes, New, Settings) → board → tools (Undo, Erase, Notes, Pause) → 1–9 pad
under the thumb. Settings is a pushed screen: statistics per level, Show mistakes, Privacy, Support, Reset.
Interaction: tap a square, then a number. Notes mode turns the pad into pencil marks. Pause swaps the board for a
same-size sheet (pause symbol, "Paused", Resume) and hides the tools and pad, so a pause is not a free look; it is
screen state only and is not saved.

## Composition, typography, colour, shape

- Board width = screen width − 24 pt, at most 58% of the height and 720 pt (iPad). Pad keys share the board's column grid.
- Digits: Georgia (iOS) / serif (Android); givens bold, entries regular. UI text: system font.
- Light: paper #F4F0E6, sheet #FFFDF7, graphite #22201C, pencil #1F4E8C, mistake #B3261E. Dark: paper #151412,
  sheet #1E1D1A, graphite #F1EDE4, pencil #9CC2FF, mistake #FFB4AB. All text pairs ≥ 4.5:1.
- Heavy 2 pt box rules, 0.5 pt cell rules. 12–16 pt corner radius on controls; the grid itself is square.
- Selected square, its row/column/box and matching digits are tinted (select, peer, same). Mistakes are red
  **and** underlined, never colour alone. With Show mistakes off, only entered digits that repeat a digit in
  their row, column or box are marked the same way (rule feedback; the solution is never used).

## Large text

UI text follows Dynamic Type. The timer and level label cap at 1.5× so the header stays within the board width;
at large sizes the mistakes counter becomes symbol + number and the header wraps rather than overflowing. Times are
spoken in words ("4 minutes 28 seconds"). In Settings, above 1.3× text each statistics row stacks the solved count and
best time under the level name instead of fixed-width columns (also needed for long words in German or Finnish).

## Languages

34 languages (`src/i18n/pick.ts`): en, ar, ca, cs, da, de, el, es, fi, fr, he, hi, hr, hu, id, it, ja, ko, ms, nb, nl,
pl, pt-BR, pt-PT, ro, ru, sk, sv, th, tr, uk, vi, zh-Hans, zh-Hant. The language follows the device (Hermes `Intl`;
iOS lists them in `CFBundleLocalizations`), with English as fallback. Each locale is a typed table, so a missing
string fails the type check; phrases are functions so each language owns word order and plural forms. Board and pad
digits stay Western 1–9 everywhere. Arabic and Hebrew lay out right to left except the grid and the number pad, which
keep left-to-right order so rows, columns and the pad match the spoken labels. Translations were written by model
translators and reviewed by the commander; native-speaker review is still pending.

## Imagery and icons

`@foundry/icons` only (SF Symbols / Material Symbols): add, settings, undo, erase, pencil, puzzle, calendar,
done, warning, pause, play. App icon: a 3×3 block grid on paper with the centre block in pencil blue and a tick. No mascots,
no illustrations.

## Motion and haptics

No decorative animation. Selection haptic when Notes is toggled or a setting changes; success haptic on solve.
No haptic per digit (too frequent) and none on errors. Reduced motion: nothing to reduce.

## States

- First launch: today's daily puzzle opens immediately, nothing selected, one hint line ("Tap a square, then a
  number.").
- New day: if the saved puzzle is finished and today's daily is not yet solved, launch opens today's daily
  (Medium). An unfinished puzzle is always resumed. Decided once, when saved data loads.
- In progress: saved after every move; timer runs only while the board is on screen and the app is active.
- Solved: a card replaces the tools with time, mistakes, best time and New puzzle. When the solve beats every
  earlier solve of that level, a "New best" mark (symbol + word, no animation) sits under the time.
- Paused: the board is covered and the clock frozen until Resume (or a new puzzle).
- Saved game unreadable: its raw text is copied once to `gridwell.game.v1.unreadable` (an existing copy is never
  replaced), then today's puzzle opens.
- Statistics empty: em dash for best time, "0 solved".

## Platform differences

iOS: native stack header for Settings with swipe-back. Android: system back returns from Settings; edge-to-edge.
Both: system light/dark, no custom navigation.

## Distinctness

Compared with Sudoku.com, "Sudoku Offline – Puzzle Game" and "Sudoku Classic": (1) hierarchy — the board and
pad only, no coins/levels/map; (2) composition — pad shares the board's column grid; (3) typography — serif
digits on paper vs sans on white; (4) imagery — no art, no themes; (5) interaction — mistakes optional, no
lives or game-over. Compared with Foundry apps: the only game; no lists, forms or records.

## Anti-patterns

Ads, lives/hearts, coins, streak guilt, rating prompts mid-game, account prompts, hints that solve for you,
any network call except the anonymous usage statistics (the Settings switch), paywalls (launches free).

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 500 solve records, an
Expert game with 300 undo steps. Flow: cold launch to an accepted digit, 20 digit/notes inputs, new Expert puzzle.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 60, "slowFramesPercent": 2, "peakMemoryMiB": 180, "downloadMiB": 30 },
  "android": { "coldStartP90Ms": 2000, "feedbackP95Ms": 100, "slowFramesPercent": 4, "peakMemoryMiB": 220, "downloadMiB": 35 }
}
```

New-puzzle generation is synchronous on the JS thread: measured 12 puzzles (all levels) in 0.15 s on an M-series
Mac in tests; must stay under 250 ms on the slowest device or move off the main interaction.
