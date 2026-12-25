# Arraytag: solar panel serial map

A free, offline app for residential solar installers. Draw the roof faces, scan or type each module's serial onto its
place, and hand over a PDF or CSV. Years later a technician finds the module by the last signs of its serial.

- **Status:** building. Not submitted. No screen has been seen on a simulator or device, and no native build was made. Demand
  is not validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.arraytag`. The name is a working name, not cleared.
- **Language:** English only.

## Where things are

| Path         | What it holds                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/model/` | Pure logic, no device: roof and strings (`job`), walking order (`walk`, `run`), labels (`label`), comparison (`pattern`), `checks`, validation (`valid`), backup (`bundle`), exports, nudges |
| `src/keep/`  | The database (one row for each job), the one way to change a job, the review request                                                                                                         |
| `src/phone/` | Files and sharing, local notifications                                                                                                                                                       |
| `src/board/` | The drawn roof, its tools, the camera strip                                                                                                                                                  |
| `src/ui/`    | Colours, print, controls, pages                                                                                                                                                              |
| `app/`       | Screens                                                                                                                                                                                      |
| `tests/`     | Node tests. `support/` holds stand-ins for native modules on a real SQLite                                                                                                                   |

## Rules the code keeps

- A run never writes over a serial. A replaced module goes through a swap, which keeps the old serial.
- A repeated or odd serial waits for an answer before it lands. The answer is the installer's.
- A string is an ordered list of places, so its positions have no gaps, and a place is on one string at most.
- A write comes first and is shown afterwards. If the phone refuses, nothing changes on screen.
- A job that cannot be read is counted, never written over, and does not lock the others.
- A backup with one bad thing in it is refused as a whole.
- Nudges never name a job. The board does not mirror in right-to-left languages.
- No statement about warranty, safety or whether a serial is genuine.

## Commands

From this folder: `npm test`, `npm run typecheck`, `npm run doctor`, `npm run art` (icons), `npm run ios` and
`npm run android` (development builds). `EXPO_PUBLIC_DEMO_SEED=1` builds show the sample roof for store pictures and read,
write and schedule nothing.
