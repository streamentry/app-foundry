# Boltrun: upholstery fabric calculator

Free and offline. Enter the pieces of a chair and the repeat of the cloth; the app lays them on the roll, shows the
drawing, and gives the length to order and a numbered cut sheet.

- **Status:** built in code, not released, not submitted. Never run on a simulator, an emulator or a device. Demand not
  validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.boltrun`. Boltrun is a working name and not cleared.
- **Language:** English only, like its sibling apps on `main`. All words are in `src/words.ts`, `src/core/sheet.ts` and
  `src/core/lines.ts`.

## Map

| Path                    | What it holds                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/core/grain.ts`     | Lengths as whole grains of 1/160 mm, so inches and millimeters are both exact; the tape pad; writing lengths |
| `src/core/layout.ts`    | The layout: repeat lines, motifs, half drop, matched sets, turning, railroading                              |
| `src/core/welt.ts`      | Straight and bias strips, first from free cloth, then from extra length                                      |
| `src/core/job.ts`       | A job, its estimate (order, waste, cost), the comparison of both runs, its stages                            |
| `src/core/`             | Also pure: check of stored data, backup, CSV, cut sheet, money, nudges and their memory, drawing geometry    |
| `src/shop/`             | Storage (SQLite, one row per job), what the owner can do, files and share sheet, local notifications         |
| `src/ui/`, `app/`       | Controls, the drawn roll, the pad; one file per page                                                         |
| `tests/theater.mjs`     | Runs the real pages in Node over stand-ins for native components. Shows behavior, not looks                  |
| `scripts/draw-mark.mjs` | Draws the icons (`npm run art`)                                                                              |

## Rules the code keeps

- No length is converted or rounded when it is stored. Changing a job from inches to centimeters changes no length.
- An order is rounded up, never down. Pieces are never laid upside down, so a nap or a print keeps its direction.
- The layout is called worked out by rule, never the shortest. Presets are called typical until changed or confirmed.
- What could not be read back is not written. A row that cannot be read is shown, never overwritten and never dropped
  without a yes. A backup is right in every part, or none of it is used.
- Nothing is scheduled before a yes, more often than every three days, or from three weeks after the last visit.

## Commands

```sh
npm test -w @foundry/boltrun
npm run typecheck -w @foundry/boltrun
npm run art -w @foundry/boltrun
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/boltrun   # made-up jobs; reads, writes and schedules nothing
```
