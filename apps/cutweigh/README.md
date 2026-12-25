# Cutweigh: meat yield test

A free, offline book of cutting tests for butchers. Weigh the piece that came in, weigh every cut, by-product and waste
that leaves it, and read the yield, what each cut really cost and which shelf price is too low.

**Status:** building. Never run on a simulator, an emulator or a device; not submitted. Demand not validated. "Cutweigh" is
a working name and is not cleared. See `BRIEF.md`, `DESIGN.md` and `QA.md`.

Identifier: `app.runlumi.tiniapps.cutweigh`, version 1.0.0, build 1.

## Where things are

| Path                    | What it holds                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `src/domain/exact.ts`   | The one place that rounds: `divide` (half up) and `shareOut` (parts that add back up)      |
| `src/domain/figures.ts` | A ticket's sums: out, left, loss, yield, cost per unit of cut                              |
| `src/domain/costs.ts`   | Cost by weight and by value, break-even, margin, target margin                             |
| `src/domain/`           | Also pure: reuse, comparison, bar, sheet, CSV, backup, validation, nudges and their memory |
| `src/state/ledger.ts`   | Storage: SQLite, one row per test                                                          |
| `src/state/act.ts`      | The one way to change anything: refuse in words, or save, then plan the nudge              |
| `src/services/`         | Files, share sheet, local notifications                                                    |
| `src/words.ts`          | Every English word on the pages. Nudges: `domain/nudgeLines.ts`. Reasons: `domain/why.ts`  |
| `src/ui/`, `src/views/` | The app's own controls; `app/` has the routes                                              |
| `scripts/draw-art.mjs`  | Draws the icon, the launch picture and the notification icon (`npm run art`)               |

## Rules the code keeps

- A weight is kept exactly as it was typed: whole grams in a kg test, whole hundredths of a pound in an lb test. Money is whole minor units. Sums are exact fractions until one last division.
- What cannot be worked out is a reason in words, never a number: see `Said` in `src/domain/types.ts`.
- More weighed out than came in is shown and recorded. It is never cut off at zero.
- A price belongs to a cut: all tubs of one name on a ticket share it, and a backup that says otherwise is refused. A cut has a price above zero or none; a by-product at zero is given away.
- A test keeps the unit and currency it was started with.
- Weights, also the weight in, change only while a ticket is open. Prices, cost and names can change later.
- Yield is about weight alone: cuts over weight in, and cuts with by-products over weight in.
- A ticket with more out than in is kept and marked, and left out of every comparison.
- A change is written first and shown afterwards. If it cannot be written, nothing changes and the owner is told.
- A saved test that cannot be read is kept, counted and can be sent out. It is never written over.
- A backup is right in every part or refused, and replaces nothing before the owner confirms.
- The app never suggests a yield.
- No question about notifications before the first closed test.

## Commands

```sh
npm test -w @foundry/cutweigh
npm run typecheck -w @foundry/cutweigh
npm run art -w @foundry/cutweigh
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/cutweigh   # made-up tests; reads, writes and schedules nothing
```
