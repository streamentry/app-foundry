# Skeinlot: yarn stash tracker

A free, offline stash for knitters and crocheters that counts by dye lot. A project asks for an amount; the app
answers whether one lot covers it, holds those skeins, or says how many to buy and of which lot.

- **Exports:** the yarn list and the shopping list as CSV; projects, needs, holds and notes only in the backup.
- **Status:** built, not released, not submitted. Never run on a simulator, an emulator or a device. Demand not
  validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.skeinlot`. The name is a working name, not cleared.

## Where things are

| Path                   | What it holds                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/domain/stash.ts`  | The rules: lots, needs, holds, the lot check (`plan`), the shopping list                                    |
| `src/domain/`          | Also pure: whole-stash check, backup, CSV, nudges and their memory, finished tasks, shelf and project lists |
| `src/strings.ts`       | Every English word on the screens, and the sentence of the lot check. Nudge lines: `domain/nudgeLines.ts`   |
| `src/state/keep.ts`    | Storage: SQLite, one row per version of the stash, the last five kept                                       |
| `src/state/act.ts`     | The one way to change anything: refuse, save, then plan nudges and count finished tasks                     |
| `src/services/`        | Files and share sheet, local notifications                                                                  |
| `src/ui/`, `src/views` | The app's own controls and the larger pieces of pages; `app/` has the routes                                |
| `scripts/draw-art.mjs` | Draws the icons (`npm run art`)                                                                             |

## Rules the code keeps

- Amounts are whole tenths of a skein. What to buy is rounded up to whole skeins.
- No lot can be held beyond what is on hand, and a one-lot need never holds from a second lot.
- The lot a need was begun in is remembered and cannot be deleted while its project is open.
- A stash is written only if it could be read back, in one transaction. One that cannot be read is never overwritten.
- A backup is right in every part or it is refused, and it replaces nothing before the owner confirms.
- Two lots without a label are never the same lot, and a labeled lot is offered before an unlabeled one.
- A project needs a yarn once. Asking for less lets the surplus go.
- Finishing a project that holds yarn asks whether it was used or put back.
- Nothing is scheduled before a yes, about the sample stash, or while settings could not be read.

## Commands

```sh
npm test -w @foundry/skeinlot
npm run typecheck -w @foundry/skeinlot
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/skeinlot   # sample stash; reads, writes and schedules nothing
```
