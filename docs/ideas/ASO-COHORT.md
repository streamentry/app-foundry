# Offline ASO cohort (2026-12-13)

[Research](../research/2026-12-13-offline-aso-top20.md) · [Raw keyword scan](../research/2026-12-13-offline-aso-keyword-scan.csv)

Goal: offline-first apps that can each reach more than 1,000 MAU from App Store search. Launch free.
Status: competition was scanned; **search popularity is not yet measured**. Titles are keyword-led hypotheses, not cleared names.

## New research apps (IDs 121–135)

| ID | Rank | Title | Primary keyword | Scan score | Flow |
|---:|---:|---|---|---:|---|
| 121 | 1 | [Sudoku Offline: Gridwell](../../apps/ideas/offline-sudoku/README.md) | sudoku offline | 6.65 | session |
| 122 | 3 | [Flashcards Offline: Cardwise](../../apps/ideas/offline-flashcards/README.md) | flashcards | 7.03 | flashcard |
| 123 | 4 | [Meditation Timer: Stillbell](../../apps/ideas/meditation-timer/README.md) | meditation timer | 6.99 | session |
| 124 | 5 | [Expense Tracker: Pennyline](../../apps/ideas/offline-expense-tracker/README.md) | expense tracker offline | 6.58 | ledger |
| 125 | 6 | [Unit Converter: Swapscale](../../apps/ideas/unit-converter/README.md) | unit converter | 6.55 | calculator |
| 126 | 8 | [Ruler & Tape Measure: Inchly](../../apps/ideas/tape-measure/README.md) | tape measure | 7.29 | measure |
| 127 | 10 | [Tally Counter: Clicktick](../../apps/ideas/tally-counter/README.md) | tally counter | 6.02 | counter |
| 128 | 11 | [Dice Roller: Rollstone](../../apps/ideas/dice-roller/README.md) | dice roller | 6.79 | ledger |
| 129 | 12 | [Sound Meter: Hushgauge](../../apps/ideas/sound-meter/README.md) | sound meter | 6.32 | measure |
| 130 | 13 | [Loan Calculator: Payline](../../apps/ideas/loan-calculator/README.md) | loan calculator | 6.38 | calculator |
| 131 | 15 | [Chess Clock: Duelclock](../../apps/ideas/game-clock/README.md) | chess clock | 9.52 | session |
| 132 | 17 | [Minesweeper: Quietfield](../../apps/ideas/minesweeper/README.md) | minesweeper | 5.9 | session |
| 133 | 18 | [Golf Scorecard: Parline](../../apps/ideas/golf-scorecard/README.md) | golf scorecard | 5.81 | ledger |
| 134 | 19 | [Workout Log: Setbook](../../apps/ideas/gym-workout-log/README.md) | gym workout log | 5.85 | ledger |
| 135 | 20 | [Birthday Reminder: Candleday](../../apps/ideas/birthday-reminder/README.md) | birthday reminder | 5.89 | timeline |

## Promotions of existing work (no new app)

| Rank | Keyword | Existing app | Action |
|---:|---|---|---|
| 2 | plant watering reminder | [Canopy Plant Care](../../apps/plant-watering/README.md) | Retitle and keyword the existing app for "plant watering reminder"; add widgets. |
| 7 | tip calculator | [Shared Cost Split (087)](../../apps/ideas/shared-cost-split-offline/README.md) | Add a tip step and target "tip calculator" + "bill splitter" in one listing. |
| 9 | subscription tracker | [Subscription Renewal Notebook (081)](../../apps/ideas/subscription-renewal-offline/README.md) | Retitle for "subscription tracker"; lead with no bank login. |
| 14 | days until countdown | [Orbit Countdown](../../apps/countdown-widget/README.md) | Retitle for "days until" / "countdown"; Lock Screen widgets first. |
| 16 | score keeper | [Board Game Score Sheets (069)](../../apps/ideas/boardgame-scorepad/README.md) | Retitle for "score keeper" / "scoreboard". |

## Built as store apps

| Rank | Store app | Built |
|---:|---|---|
| 1 | [Gridwell](../../apps/gridwell/README.md) | 2026-12-14 |
| 3 | [Flipdeck](../../apps/flipdeck/) | 2026-12-14 |
| 4 | [Stillbell](../../apps/stillbell/) | 2026-12-15 |
| 5 | [Spendbook](../../apps/spendbook/) | 2026-12-16 |
| 6 | [Swapscale](../../apps/swapscale/README.md) (unit converter) | 2026-12-19, build cycle `20261219-1307` |

Rank 2 (plant watering) is a promotion, not built yet. Next new build in rank order: 8, tape measure (needs AR /
camera; the cycle may skip it for that), then 10, tally counter.

## Build order

The shared renderer only logs records. Most of these apps win on an interactive core it cannot draw, so each one
needs a bespoke screen before promotion (see each app's DESIGN.md). Order: Sudoku (121) first, then the apps with
a daily loop: flashcards, meditation timer, expense tracker, tally counter.
