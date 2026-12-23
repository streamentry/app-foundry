# ColdHold QA

Record only what was actually run. Results for each version are in the table at the end.

## Automated (run before every build)

- `npm test -w @foundry/coldhold`: temperature conversion and rounding, keypad, band checks at exact boundaries, the
  corrective-action rule, board status and order, rounds, trends, reminder planning, checklist reset, CSV escaping, the printed
  report, backup round trip and rejection, palette contrast, and all 70 languages (keys, plural forms, placeholders).
- `npm run typecheck -w @foundry/coldhold`, `npx eslint apps/coldhold`, `node scripts/check-pro-vertical-apps.mjs coldhold`.

## Screen flows (Maestro, `.maestro/`)

Install a Release build made without `EXPO_PUBLIC_DEMO_SEED` on a booted simulator or emulator, then
`maestro test apps/coldhold/.maestro`. Each flow starts from a clean install.

| Flow                              | Covers                                                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 01-first-run                      | counting units, the disabled button at zero, records kept after a restart                                                               |
| 02-round                          | a round: good reading, missing initials, out of range with action and note, recheck reminder, skip, summary, recheck closes it          |
| 03-keypad                         | sign, one decimal, too many digits, backspace, leaving without saving                                                                   |
| 04-units                          | type required, reference limit, stepping a limit, own name and interval, delete                                                         |
| 05-checklist                      | example tasks, tick, untick, add and delete a task                                                                                      |
| 06-log-and-report                 | filters, report sheet, PDF, unit history                                                                                                |
| 07-language                       | scale, kitchen name, German with a German date, Arabic (right to left), back to the device language                                     |
| 08-reminders, 09-reminders-denied | the offer, switches and times, permission refused                                                                                       |
| 10-actions-and-delete             | corrective actions, backup file, both delete questions                                                                                  |
| 11-fahrenheit                     | a °F limit stays a whole number, 0.1 °F outside it needs an action, a value is shown as typed, renaming a unit in °C keeps its °F limit |

## By hand (iOS and Android, light and dark)

- [ ] A reading exactly on the maximum is in range; 0.1 above is not (in °C and °F).
- [ ] With the action list emptied, an out-of-range reading cannot be saved and the sheet says to add an action.
- [ ] A recheck reminder arrives after 30 minutes; tapping it opens that unit. A reading inside the limits cancels it.
- [ ] A unit checked an interval ago is due again when the app comes to the front. Tasks start unticked after midnight.
- [ ] The PDF: no row or heading splits across pages; actions sit under their reading; Letter in the US, A4 elsewhere.
- [ ] CSV in a spreadsheet: a note like `=1+1` shows as text and −18.0 is a number.
- [ ] Backup, delete all, restore gives back units, readings, rechecks, tasks and ticks. A damaged file changes nothing.
- [ ] Status is readable in words with colour removed. Reduce Motion: the band marker appears in place.
- [ ] VoiceOver and TalkBack: a unit card reads name, kind, status, last reading, limits, next check; keys have names.
- [ ] Largest text size: the keypad is reachable, no word is broken, nothing is cut off.
- [ ] iPad and landscape: one centred column. Right to left: layouts mirror, temperatures and the band do not.
- [ ] Long languages (German, Finnish, Tamil) fit on tiles, buttons and chips.

Performance (signed release build, iPhone SE 3rd gen and Pixel 6a, 12 units and about 26,000 readings)

- [ ] Cold start, tap to feedback, slow frames, peak memory and download size against the budgets in `DESIGN.md`.

## Results

| Date       | Build                                                        | Device                                | Result                                                                                                                                                               |
| ---------- | ------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-23 | 1.1.0 (5), Release, simulator, final code                    | iPhone simulator, iOS 18.5            | Flows 01 to 11 pass (539 steps)                                                                                                                                      |
| 2026-12-23 | 1.1.0 (2), release APK signed with the debug key, final code | Android 16 emulator, Pixel 7 profile  | Flows 01 to 11 pass (530 steps), no crash                                                                                                                            |
| 2026-12-23 | 1.1.0 (5), before the last date and icon changes             | iPhone simulator, iOS 18.5            | By hand: a tapped weekly reminder opens the log, from the Home Screen and inside the app; changing the language afterwards stays on the board                        |
| 2026-12-23 | 1.1.0 (2), before the last date change                       | Android 16 emulator                   | By hand: dark mode; text at 200% on eight screens;a due reminder arrives with its icon, and tapping it opened the round of due units; dates read in all 70 languages |
| 2026-12-23 | 1.1.0, screenshot build                                      | iPhone 16 Pro Max simulator, iOS 18.5 | Six screens captured in 34 languages; the top of every screen and at least one full screen looked at in each; largest text size in English                           |
| 2026-12-23 | 1.1.0 source                                                 | Node 24                               | 181 tests pass                                                                                                                                                       |

Not run for 1.1.0: physical devices, VoiceOver and TalkBack by hand, iPad, a store-signed build, restore through the system file picker, and a
review of the translations by native speakers.
