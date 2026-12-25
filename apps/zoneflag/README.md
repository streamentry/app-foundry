# Zoneflag: sprinkler zone map

Flags on your own photo of the yard: which controller station waters what, where buried parts are, what was repaired.
Free, offline, no account.

- **Status:** building. Never run on a simulator, an emulator or a device. Not submitted. Demand not validated.
- **Identifier:** `app.runlumi.tiniapps.zoneflag`. The name is a working name and is not cleared.
- Why and for whom: `BRIEF.md`. How it should look and behave: `DESIGN.md`. What was checked: `QA.md`.

## Where things are

| Path         | What it holds                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| `src/yard/`  | The yard and its rules, without any device: lengths, places on a picture, changes, walk, papers, full check |
| `src/nudge/` | Which nudge comes when, its words, and what the app remembers of earlier ones                               |
| `src/keep/`  | SQLite, one row for each thing; the backup (a plain ZIP) and its strict reader; the made-up demo yard       |
| `src/phone/` | Camera and album, share sheet and PDF, notifications, review request, and `act.ts`, the one way to change   |
| `src/ui/`    | The picture with its gestures, the keypad, the two-tape drawing, controls                                   |
| `app/`       | The pages                                                                                                   |
| `scripts/`   | `draw-flag.mjs` draws the icons, the demo yard and the site pictures                                        |

## Rules the code keeps

- A length is a whole number of eightieths of a millimeter. A sixteenth of an inch is 127 of them, a millimeter 80.
- A place is two whole numbers from 0 to 10,000, relative to the picture.
- A yard is written only as a whole transaction, and data that cannot be read is never written over.
- A backup is right in every part or refused. Its pictures get new names; the old yard goes only when all are stored.
- Nothing rings before a yes. State nudges end 21 days after the last visit; a date the owner set is kept.
- The app never says when to water, drain or dig.

## Commands

```sh
npm test -w @foundry/zoneflag
npm run typecheck -w @foundry/zoneflag
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/zoneflag   # made-up yard; reads, writes and schedules nothing
```
