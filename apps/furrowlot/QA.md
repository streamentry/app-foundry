# Furrowlot: what was and was not checked

2026-12-24, launch-factory scheduled run, in a worktree of `origin/main` (`3fda81a7`). **Stage: building. Not release-ready.** The checklist in `QA-checklist.md` is an unfilled copy of the master plus this app's own cases; no rubric has a score.

## Ran, with results

- App tests (`test` script of this workspace): 63 tests, 63 passed, 0 failed. Written before the code they test; the first run failed on missing modules.
- Type check of this workspace: no errors.
- Repository `check` script (types, every workspace's tests, architecture, ideas, store, release, copy, market, site and telemetry checks): exit 0; 3,551 tests counted in its output, 0 failed.
- Repository `lint` script: exit 0.
- `doctor` script of this workspace (`expo install --check`): dependencies up to date. Six packages are excluded from that check in `package.json`, as in the sibling apps.
- Formatter: the app folder passes `prettier --check`. The repository as a whole does not, and did not before this change.
- Telemetry wiring script for this app: nothing to add (dependencies and privacy manifest already present). The repository telemetry check passes for it.
- Site: `site:build` exit 0, `site:verify` "123 pages, 122 indexable, all checks passed". Not deployed.
- JavaScript bundles: `expo export` for iOS (3.1 MB) and Android (3.2 MB) build. Output in `/Volumes/SSD/app-foundry-builds/furrowlot/`. No native build was made.

## Not done, not verified

- **No screen has been seen.** No simulator, emulator or device was used in this run; the simulator tool refuses scheduled sessions. Layout, fonts, icons, the tab bar, the keypad, sheets, alerts, haptics, dark theme, text scaling, right-to-left, VoiceOver and TalkBack are all unverified. The icon PNGs were looked at as images only.
- No native build, signed build, store record, screenshot or `release:check` run.
- Notifications, the permission question, the review prompt, file sharing, the file picker and restore were never exercised on a device. Their planning and validation logic is tested; the calls into the system are not.
- No real send of usage statistics, and no check that a signed build carries the telemetry configuration.
- No competitor was installed or timed. The advantages in `BRIEF.md` are hypotheses.
- No target user has seen it. Demand not validated.
- Performance budgets in `DESIGN.md` are not measured. Known cost: every save turns the whole log into text to find the changed month; fine for a few thousand crates, unmeasured beyond.
- No independent review of this code yet; the parent run does that next.
- The name Furrowlot has not been checked for trademarks or store availability.

## Open points

- English only. The sibling apps of this week are too; the repository asks for more than 30 languages before release.
- The Android monospace face and serif face vary by maker; the look there is a guess until seen.
- "Restaurant" uses the briefcase symbol and the Field tab the dashed-square symbol, the nearest in the shared set. A fork-and-knife and a field symbol would need new entries in `@foundry/icons`.
- A sent entry is filed under the month it was sent in local time. Changing time zone can move one to a neighbouring month file; it is rewritten at the next save and nothing is lost. Not tested on a device.
- Weigh keeps one scroll view above a fixed Save button. On a very small phone the keypad may need scrolling; the shorter key height below 700pt is untested.
- No picture of the lot code to print, and no label printing. Growers write the code on the crate.

## Notes for the release checklist

- Privacy labels when it ships: App Store "Data Not Linked to You": Usage Data (Product Interaction), Identifiers (Device ID). Play: App interactions, Device or other IDs, collected, not shared, encrypted.
- Notes: local notifications; permission asked once, after the first lot is fully sent, or when a switch in Settings is turned on. Concept, triggers and sample lines are in `DESIGN.md` and `src/domain/nudges.ts`. No screenshot of the Settings controls exists yet.
- Review prompt: completion event is a lot fully sent; thresholds are the shared defaults of `@foundry/review-request`.
