# Wingcall: recital planner

A free, offline planner for music teachers. Acts and what each needs on stage become a clock timeline with the stage changes worked out;
a run page keeps time on the day.

- **Status:** building. Not submitted, never run on a simulator, an emulator or a device. Demand not validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.wingcall`. The name is a working name, not cleared.

## Where things are

| Path                     | What it holds                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `src/domain/timeline.ts` | Stage changes from neighbouring setups, start times, the verdict against the target                     |
| `src/domain/checks.ts`   | Clashes, missing lengths, missing interval, target, level order                                         |
| `src/domain/arrange.ts`  | The suggested order: fixed rules, no chance                                                             |
| `src/domain/run.ts`      | The day: taps, drift, call times. `report.ts` compares with the plan                                    |
| `src/domain/`            | Also: papers, CSV, backup, strict reading of stored data, nudges, setups, the sample                    |
| `src/state/store.ts`     | SQLite: one row per recital with the version before it; unreadable entries are put aside, never dropped |
| `src/state/act.ts`       | Every change a person can make, with undo                                                               |
| `src/services/`          | Share sheet and files, local notifications                                                              |
| `src/views`, `src/ui`    | The timeline with its drag, and the app's own controls. `app/` has the routes                           |
| `src/strings.ts`         | Every English word on the screens. Nudge lines: `src/domain/nudgeLines.ts`                              |
| `scripts/draw-icons.mjs` | Draws the icons (`npm run icons`)                                                                       |

## Rules the code keeps

- An act without a length is counted at the guess, marked, and the end time then says "about". A new act has no length.
- Calls are rounded down and ends are rounded up to the minute.
- A welcome or an interval hides the change behind it as far as it is long enough. Awards and photos do not.
- A suggestion never adds a clash, never moves a break or a pinned act, and is the same every time.
- Marks of a run belong to the first items of the programme in order. The programme is locked while it has a run.
- What cannot be read back is never written, and a backup is right in every part or refused.
- No student's name in a notification or in usage statistics.

## Commands

```sh
npm test -w @foundry/wingcall
npm run typecheck -w @foundry/wingcall
WINGCALL_PAGES=/some/folder npm test -w @foundry/wingcall   # also writes rough drawings of the screens as HTML
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/wingcall    # sample recital; reads, writes and schedules nothing
```
