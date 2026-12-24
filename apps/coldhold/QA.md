# ColdHold QA

Record only what was actually run. Results for each version are in the table at the end.

## Automated (run before every build)

- `npm test -w @foundry/coldhold`: temperature conversion and rounding, keypad, band checks at exact boundaries, the
  corrective-action rule, board status and order, rounds, trends, reminder planning, checklist reset, CSV escaping, the printed
  report, backup round trip and rejection, palette contrast, and all 71 languages (keys, plural forms, placeholders).
- `tests/listings.test.mjs`: the store text of every language (fields, lengths, bullets, no claims, no wasted keywords).
- `npm run typecheck -w @foundry/coldhold`, `npx eslint apps/coldhold`, `node scripts/check-pro-vertical-apps.mjs coldhold`.

## Screen flows (Maestro, `.maestro/`)

Install a Release build made without `EXPO_PUBLIC_DEMO_SEED` on a booted simulator or emulator, then
`maestro test apps/coldhold/.maestro`. Each flow starts from a clean install. Run them on the newest iOS as well as on an older
one: iOS 26 draws a sheet's title bar over its content, and a fault that hid the last row of keys showed only there.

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
| 12-sideways                       | turning the phone while typing keeps the number, every key and the main button in view on its side, action and save                     |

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
- [ ] Keypad with a recheck note in a round: every key fully visible at 375 × 667, 360 × 640, 360 × 740 and on a phone on its side,
      also with three-button navigation (its bar is at the side then).
- [ ] iPad and landscape: one centred column. Right to left: layouts mirror, temperatures and the band do not.
- [ ] Long languages (German, Finnish, Tamil) fit on tiles, buttons and chips.

Performance (signed release build, iPhone SE 3rd gen and Pixel 6a, 12 units and about 26,000 readings)

- [ ] Cold start, tap to feedback, slow frames, peak memory and download size against the budgets in `DESIGN.md`.

## Results

| Date       | Build                                                        | Device                                                | Result                                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-23 | 1.1.0 (5), Release, simulator, final code                    | iPhone 17 Pro simulator, iOS 26.5                     | Flows 01 to 12 pass (591 steps). The build before the sheet fix failed in 02, 03, 04, 06, 10 and 11                                                                                                                                             |
| 2026-12-23 | 1.1.0 (5), Release, simulator, final code                    | iPhone 16e simulator, iOS 18.5                        | Flows 01 to 12 pass (593 steps)                                                                                                                                                                                                                 |
| 2026-12-23 | 1.1.0 (2), release APK signed with the debug key, final code | Android 16 emulator, Pixel 7 profile                  | Flows 01 to 12 pass (580 steps), no crash                                                                                                                                                                                                       |
| 2026-12-24 | 1.1.0 (5), Release, simulator, with the dark start (#181)    | iPhone 17 Pro simulator, iOS 26.5                     | Flows 01 to 12 pass (591 steps). Dark start recorded: black, then the app                                                                                                                                                                       |
| 2026-12-24 | 1.1.0 (2), release APK signed with the debug key, with #181  | Android 16 emulator, Pixel 7 profile                  | Flows 01 to 12 pass (580 steps); 06 failed once when the emulator's web engine crashed, then passed twice                                                                                                                                       |
| 2026-12-24 | 1.1.0 (2), release APK signed with the debug key, with #184  | Android 16 emulator, Pixel 7 profile                  | Start recorded in dark and light: icon on the app's background, then the app, no white or grey. 11 of 12 flows passed at once; flow 10 failed because it went back while a dialog was closing, and passed three times after that wait was added |
| 2026-12-23 | 1.1.0 (5), sheet fix                                         | iPhone SE and 13 mini simulators, iOS 26.5            | Every key in view in English, in Burmese with a recheck note and on its side; at the largest text size every key can be reached by scrolling. iPhone 17e: English only                                                                          |
| 2026-12-23 | 1.1.0 (5), before the last date and icon changes             | iPhone simulator, iOS 18.5                            | By hand: a tapped weekly reminder opens the log, from the Home Screen and inside the app; changing the language afterwards stays on the board                                                                                                   |
| 2026-12-23 | 1.1.0 (2), before the last date change                       | Android 16 emulator                                   | By hand: dark mode; text at 200% on eight screens;a due reminder arrives with its icon, and tapping it opened the round of due units; dates read in all 70 languages                                                                            |
| 2026-12-23 | 1.1.0, screenshot build                                      | iPhone 17 Pro Max simulator, iOS 26.5                 | Six screens captured in 45 languages with the sheet fix; all six looked at in every language, scaled down                                                                                                                                       |
| 2026-12-23 | 1.1.0, earlier screenshot build                              | iPhone 16 Pro Max simulator, iOS 18.5                 | Largest text size in English                                                                                                                                                                                                                    |
| 2026-12-23 | 1.1.0 (2) and (5), final layout                              | Android 16 emulator and iPhone SE simulator, iOS 18.5 | Keypad with a recheck note in Burmese at 360 x 640, 360 x 656 with buttons, 375 x 667, 360 x 740 and on its side, in Khmer at 360 x 656, on the iPhone SE in Burmese: every key fully visible, none under 48 dp or 44 pt, no letter cut off     |
| 2026-12-23 | 1.1.0 (2), final code                                        | Android 16 emulator                                   | Keypad with a recheck note measured at eight window sizes with gesture navigation and four with buttons: every key fully visible, none under 48 dp; the same with text at 200% on the Pixel 7 profile                                           |
| 2026-12-23 | 1.1.0 (2), before the keypad change                          | Android 16 emulator                                   | Restore through the system file picker: a good backup restores the same records; a damaged file, one from a newer version and a file from elsewhere are refused and change nothing                                                              |
| 2026-12-23 | 1.1.0 (2)                                                    | Android 16 emulator at 13-inch tablet size            | Board, log, settings, language, report, units, keypad, history and action list: one centred column upright; board, log and history also on its side                                                                                             |
| 2026-12-23 | 1.1.0 (2), before the lone-minus fix                         | Android 16 emulator, TalkBack on                      | Board, entry sheet, an out-of-range value, its action, saving and the recheck screen done by TalkBack only: every control has a name, sensible order, disabled states spoken                                                                    |
| 2026-12-23 | 1.1.0 source                                                 | Node 24                                               | 279 tests pass                                                                                                                                                                                                                                  |

Not run for 1.1.0: physical devices (skipped by the owner on 2026-12-24), VoiceOver by hand, an iPad (only the same window size on Android), a store-signed build, the
Files picker on iOS, and a review of the translations by native speakers.
