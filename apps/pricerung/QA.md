# Pricerung: QA record

2026-12-24. **Not release-ready.** The app was run for the first time, on one simulator: iPhone SE, iOS 18.5, Release build without telemetry configuration. `QA-checklist.md` stays unscored: a simulator pass on one phone does not complete any of its rubrics.

## Done

- Unit tests for packs, prices, ranking, whole cases, orders, storage, backup, CSV, nudges, settings and contrast.
- Four passes by a separate reviewer agent, code only: 22, 14, 11 and 2 defects. All were changed, with tests where the logic is testable. The fourth pass approved the fixes for the 11. The last two fixes (nudge turns, planning a nudge after recovery) were reviewed in a fifth pass.
- Fifth pass: those two were sound, but 5 other defects were found and changed. Someone opening the app daily never got a price check; a price moved to another supplier showed a false rise; delivered notifications stayed after "Delete all"; the product page and one notification line claimed too much. The first two have tests. A sixth pass on those changes found 1 defect in the first (a held reminder could block one due sooner); changed, with a test, not reviewed again.
- The 11 included a large backup the app would not restore, `2.500` g read as 2.5, and an erase that could leave set-aside data behind.
- Storage: 18 million random steps with injected write failures, damaged data and read errors. No mismatch, and nothing left after a successful erase.
- Site page, privacy and support pages: written, built, passing `site:verify`, and looked at in a browser at desktop and 375 px. Live since 2026-12-23 (200 at 21:50).
- Android release build compiles (arm64, debug-signed, not run on any device or emulator).
- iOS and Android JavaScript bundles build. Results for the committed code are in the pull request.

## Seen in the simulator, 2026-12-24

iPhone SE (iOS 18.5), Release build. Only what was looked at is listed.

- Main flow by hand: first-run screen, add item, two prices, need, order, share sheet for the whole order and for one supplier, CSV and backup files written with the right content, delete a price, an item and everything.
- Edit an item (60 lb became 27.216 kg), change a price ("Up 5.8%" and the earlier price listed).
- Light and dark: list, item, price form, order, settings. Dark was not looked at for the item form.
- Largest accessibility text size, light: list, item, price form with and without the keyboard, order, settings.
- Form sheets with the keyboard open, a double tap on Save, fast typing.
- Reminders, with a test bundle that delivers after 20 to 25 seconds instead of days: permission asked only after "Turn on", allowed and declined, the Settings switch when declined, delivery, opening one from the background, with the app closed and over a half-filled form, and none shown while the app is open.

### Defects found and changed

| # | Defect | Check |
| - | ------ | ----- |
| 1 | The first field of a form sheet was hidden under its title | seen |
| 2 | Content ran behind the footer and keyboard; the footer was see-through; a gap sat under Save | seen |
| 3 | The example pack looked like typed text | seen |
| 4 | A double tap on Save also pressed the button behind it | test, seen |
| 5 | Fast typing lost letters | test, seen |
| 6 | White clock on a pale background above a sheet | seen |
| 7 | Settings switches sat out of line | seen |
| 8 | After entering a need, the answer was off screen | seen |
| 9 | VoiceOver label left out the unit of the need (read from the accessibility tree, not heard) | seen |
| 10 | "X alone costs the same" when X was the only supplier in the order | test, seen |
| 11 | The ladder drew a 1% gap as wide as a 71% one | test, seen |
| 12 | Exported files stayed in the cache after "Delete everything" | seen |
| 13 | A long item name cut the question off a reminder | test, seen |
| 14 | A tapped reminder opened its item inside a half-filled form; it now asks first | test, seen |
| 15 | Reminders piled up in Notification Center and covered the open app | seen |
| 16 | At the largest text size one title filled half the screen, words broke mid-word, and the keyboard left no room for the field | test, seen |
| 17 | A reminder due while the app was open was lost and could count as ignored | test, seen |

A separate reviewer agent read the changes (code only) and found 17, plus four smaller points, all changed: shortened reminder titles could make two items look the same (test); a replaced book's exported copy stayed in the cache, and so did iOS's copy of a picked backup (not seen working, because restore could not be run); the double-tap guard also ignored a quick first tap on an item opened from the list (seen: a double tap on Save for a new item still stays on its page); one test did not check what its name said. A second review of these last changes (2026-12-24, code only) found two more, both changed:

- A long supplier name in a reminder title pushed the item off the banner. Titles now name the item first and leave suppliers to the text (test).
- Deleting items one by one left an exported copy in the cache, and "Delete everything" was then disabled. Deleting an item now removes exported copies (not seen running).

The final code was run as a new JavaScript bundle inside the Release app built minutes earlier; no native code changed between them.

## Not done

- [ ] iPad, and any iPhone on iOS 26 (asked at 00:22, 00:27 and 00:32): access to those simulators was requested and not answered
- [ ] Save a backup to Files and restore it, a wrong file, and the replace question. The Files app's own storage fails on the iOS 18.5 simulator used; choosing a file did nothing there. Cancelling the file picker was seen and changes nothing
- [ ] Landscape insets, reduced motion, "Not now" on the reminder offer
- [ ] Restoring a very large backup on a phone
- [ ] VoiceOver and TalkBack
- [ ] Android: run the build. The changes above were not seen on Android
- [ ] Physical iPhone and Android phone, and the budgets in `DESIGN.md`
- [ ] Five target users, and the comparison with rivals on the same invoices
- [ ] Human review of the nudge lines
- [ ] Store screenshots: none taken. The phone used is not a size the App Store asks for
