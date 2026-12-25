# Coreturn: core return tracker

A free, offline board for mobile mechanics: which old parts still carry a core charge, how much money that is, which
return window ends next, and which credit has not been seen.

- **Status:** built in code, not released, not submitted. Never run on a simulator, an emulator or a device. Demand not
  validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.coreturn`. The name is a working name, not cleared.
- **Exports:** statement per supplier as text, all cores as CSV, everything as a backup file.

## Where things are

| Path                    | What it holds                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `src/logic/shop.ts`     | Suppliers, cores and every step between bins, with the reasons for refusing one     |
| `src/logic/board.ts`    | Sums, risk, order of the tags, drop-off run, closed cores by year                   |
| `src/logic/nudges.ts`   | Which nudges wait on the phone; lines in `nudge-lines.ts`, memory in `recall.ts`    |
| `src/logic/`            | Also pure: days, money, statement, CSV, backup, record checks, words                |
| `src/keep/store.ts`     | SQLite: one row per supplier and core, an attic for rows that cannot be read        |
| `src/keep/act.ts`       | The one way to change the board: refuse, save, buzz, count, plan nudges             |
| `src/phone/`            | Local notifications, files and the share sheet                                      |
| `src/ui/`, `src/views/` | The app's own controls and larger pieces; `app/` has the routes                     |
| `scripts/`              | `draw-tag.mjs` draws the icons, `likeness.mjs` compares the code with a sibling app |

## Rules the code keeps

- Sums are whole numbers of the smallest coin. A sum that could be read two ways is refused.
- Where a core is follows from its days; there is no second field that could disagree.
- A core goes one step at a time. A hand-over takes all of its cores or none.
- A returned core is still money out. Only the owner closes it.
- A credit is above zero and never above the charge.
- Writes come first, the screen afterwards. An unreadable row is never overwritten or deleted by itself.
- A backup is sound in every record or it is refused.
- Vehicle, job and notes never reach a statement or a nudge.
- Nothing is scheduled before a yes, or while settings could not be read.

## Commands

```sh
npm test -w @foundry/coreturn
npm run typecheck -w @foundry/coreturn
npm run likeness -w @foundry/coreturn -- crateback skeinlot
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/coreturn   # made-up shop; reads, writes and schedules nothing
```
