# Furrowlot: what was and was not checked

2026-12-24, launch-factory scheduled run, in a worktree of `origin/main` (`3fda81a7`). **Stage: building. Not release-ready.** The checklist in `QA-checklist.md` is an unfilled copy of the master plus this app's own cases; no rubric has a score.

## Ran, with results

- App tests (`test` script of this workspace): 83 tests, 83 passed, 0 failed (63 before the review, 20 added for its findings). The first 63 were written before the code they test and first failed on missing modules; that order cannot be shown from the commit history. The 20 review cases were run and failed before their fixes.
- Type check of this workspace: no errors.
- Repository `check` script (types, every workspace's tests, architecture, ideas, store, release, copy, market, site and telemetry checks): exit 0 after the review fixes; 3,571 tests counted in its output, 0 failed.
- Repository `lint` script: exit 0 after the review fixes.
- `doctor` script of this workspace (`expo install --check`): dependencies up to date. Six packages are excluded from that check in `package.json`, as in the sibling apps.
- Formatter: the app folder passes `prettier --check`. The repository as a whole does not, and did not before this change.
- Telemetry wiring script for this app: nothing to add (dependencies and privacy manifest already present). The repository telemetry check passes for it.
- Site: `site:build` exit 0, `site:verify` "123 pages, 122 indexable, all checks passed". Not deployed.
- JavaScript bundles after the review fixes: `expo export` for iOS (3.2 MB folder) and Android (4.3 MB folder) build. Output in `/Volumes/SSD/app-foundry-builds/furrowlot/review-dist-*`. No native build was made.

## Not done, not verified

- **No screen has been seen.** No simulator, emulator or device was used in this run; the simulator tool refuses scheduled sessions. Layout, fonts, icons, the tab bar, the keypad, sheets, alerts, haptics, dark theme, text scaling, right-to-left, VoiceOver and TalkBack are all unverified. The icon PNGs were looked at as images only.
- No native build, signed build, store record, screenshot or `release:check` run.
- Notifications, the permission question, the review prompt, file sharing, the file picker and restore were never exercised on a device. Their planning and validation logic is tested; the calls into the system are not.
- No real send of usage statistics, and no check that a signed build carries the telemetry configuration.
- No competitor was installed or timed. The advantages in `BRIEF.md` are hypotheses.
- No target user has seen it. Demand not validated.
- Performance budgets in `DESIGN.md` are not measured. Known cost: every save turns the whole log into text to find the changed month; fine for a few thousand crates, unmeasured beyond.
- The fixes made after the independent review (below) have not been reviewed again.
- The name Furrowlot has not been checked for trademarks or store availability.

## Open points

- English only. The sibling apps of this week are too; the repository asks for more than 30 languages before release.
- The Android monospace face and serif face vary by maker; the look there is a guess until seen.
- "Restaurant" uses the briefcase symbol and the Field tab the dashed-square symbol, the nearest in the shared set. A fork-and-knife and a field symbol would need new entries in `@foundry/icons`.
- A sent entry is filed under the month it was sent in local time. Changing time zone can move one to a neighbouring month file; it is rewritten at the next save and nothing is lost. Not tested on a device.
- Weigh and Send now keep the reading, the twelve keys and the button fixed at the bottom, with the choices scrolling above. That the fixed part fits is a calculation from the styles (about 400pt on a 667pt-high phone, about 465pt on an 844pt one, before the bottom inset), not something seen. At the largest text sizes it may not fit; untested.
- No picture of the lot code to print, and no label printing. Growers write the code on the crate.

## Notes for the release checklist

- Privacy labels when it ships: App Store "Data Not Linked to You": Usage Data (Product Interaction), Identifiers (Device ID). Play: App interactions, Device or other IDs, collected, not shared, encrypted.
- Notes: local notifications; permission asked once, after the first lot is fully sent, or when a switch in Settings is turned on. Concept, triggers and sample lines are in `DESIGN.md` and `src/domain/nudges.ts`. No screenshot of the Settings controls exists yet.
- Review prompt: completion event is a lot fully sent; thresholds are the shared defaults of `@foundry/review-request`.

## Independent review, 2026-12-24

A separate agent, read-only, tried to break commit `970ec35c` and compared it with Hatchpar and Pricerung. It reported 30 findings: 0 critical, 7 high, 11 medium, 12 low. It reproduced the domain findings by running the modules; the layout findings are calculations, since no screen was seen.

**Fixed (27):**

- High 1: past lots could not be found. There is now an All lots screen (magnifying glass on Today, button on Season) searched by code, crop, bed or month and day and narrowed by destination; Bed shows every crate through "Show older".
- High 2: the first crate ignored the container, so the App Review steps gave 13 instead of 11.2. A new log starts in its first container.
- High 3: a crop, bed, container or destination added from Weigh or Send was not selected on return. It is now.
- High 4: Weigh kept yesterday's date after midnight. The day follows the calendar unless chosen by hand.
- High 5: saving a record untouched after a unit switch changed its weight or length. Untouched text keeps the stored value; lengths show two decimals.
- High 6: correcting a crate's crop moved its bed. It no longer does.
- High 7: the keypad did not fit. Reading, keys and Save are fixed at the bottom; the choices fold to one line after the first crate. Still unseen (see above).
- Medium 8: the crop code field closed the keyboard after one letter.
- Medium 9: three ignored notes stopped notes for good with the switches still on. The wait now tops out at 16 days, a later opening eases it, and turning a note on in Settings resets it. This changed two earlier tests (`ignored notes come less often…`, `settling counts…`), which asserted the old rule.
- Medium 10: three note lines could say untrue things (a part-sent lot "none of it sent", "most of the crates" chosen by weight, "every 1 days"). Reworded, with tests.
- Medium 11: correcting a crate whose crop or bed was deleted showed nothing selected.
- Medium 12: deleting a used item was one-way and editing brought it back by accident. Farm setup lists deleted items with Restore; editing keeps them deleted; a code held by a deleted crop says so.
- Medium 13: "1,000" was read as 1. A comma followed by exactly three digits after a whole number above zero is refused with the reason.
- Medium 14: units started in kg and metres everywhere. A new log starts in lb and ft on a device set to the United States, Liberia or Myanmar.
- Medium 15: a changed bed length or destination kind rewrote past seasons. Each crate now records its bed's length and each sent entry its destination's kind; a change applies to the current season only. Older records without these fall back to the current value until the first change, which stamps them.
- Medium 16: text-only empty states in Farm setup and Lot now have a symbol and, in Farm setup, the Add button.
- Medium 17: rows that cannot be used are dimmed and announced as unavailable.
- Medium 18: the furrowed strip meant two things. Lot now shows a plain bar.
- Low 19 (a lot above 2,000 kg could not be sent whole), 20 (wrong message when removing a crate from a part-sent lot), 21 (byte-order mark for Excel), 22 (semicolons quoted), 23 (times bounded in a backup), 24 (the export event is now `csv_sheet_made` and described as counting the sheet being made, since the share sheet does not report whether anything was sent), 25 (a reason is shown for a weight above the limit), 28 (dates are in English in the device region's order and no longer lowercased), 29 (stale comment).
- Distinctness: exports, Keep a copy and Load a copy moved from Settings to a Records section on Season; Settings no longer has the siblings' data block. `DESIGN.md` now lists what is shared with Hatchpar as measured.

**Left open (3, all low):**

- 26: Weigh offers only today and yesterday, so older paper records cannot be typed in. Needs a date picker and a decision on how far back; not done in this run.
- 27: VoiceOver is not told the lot code after Save (live regions are Android-only). Needs an announcement call tested on a device; nothing here can be checked without one.
- 30: an unsent lot always outranks the bed and week notes. Left as designed until real use shows whether growers who never record sending want the other notes.

**Not verified:** none of these fixes ran on a simulator or device. Finding 12's Restore, the folded line on Weigh, the search field and the Records rows are new screens or controls nobody has seen. Excel on Windows and a semicolon-locale spreadsheet were not opened.
