# Crateback: what was and was not checked

2026-12-24, launch-factory scheduled run, in a worktree on branch `launch/20261224-crateback` (base `3fda81a7`). **Stage: building. Not release-ready.** `QA-checklist.md` is an unfilled copy of the master plus this app's own cases CB-01 to CB-40. No case is done and no rubric has a score.

## Ran, with results

On the code after the fixes for the first independent review. Logs are in `/Volumes/SSD/app-foundry-builds/crateback/`.

- App tests: 92 run, all passed. They cover the ledger, the slip, statements, CSV, backup, reminders, messages and contrast. They also run the real `store.ts`, `act.ts`, `slips.ts`, `restore.ts` and both services in Node, on Node's own SQLite, with stand-ins for the native modules.
- Type check of the app: no errors.
- Repository `check`: exit 0, no failed test. Repository `lint`: exit 0, no warnings.
- `doctor`, for the app and the whole repository: exit 0. Six Expo packages are excluded from that check in `package.json`, as in sibling apps.
- Prettier: the app, its site files and the icon sources pass. `docs/ideas/top-250.md` and `docs/release-queue.md` do not; they did not on the base commit either and were left as they are. The whole repository was not checked.
- JavaScript bundles for iOS and Android: exit 0, with one Node notice about an experimental function. No telemetry configuration was set. A bundle proves that the code bundles, not that it runs.
- Site: `site:build` exit 0; `site:verify` "123 pages, 122 indexable, all checks passed". Not deployed.
- The icon files were looked at as images. Nothing else was seen.

## Independent review

One pass by a separate reviewer over the first version, code only, with 24 findings. All were worked on in this change. **The fixes have not been reviewed again.**

## Not done, not verified

- **The app has never been run.** No simulator, emulator or device. No screen has been seen in any theme, size or language direction. Every statement about layout is an intention.
- No native build, no signed build, no real notification, share sheet, file picker, date picker or haptic. No VoiceOver or TalkBack.
- **Keyboard:** forms move out of its way with `KeyboardAvoidingView` on Android and scroll insets on iOS, and the slip scrolls to the note. The offsets are guesses until seen on devices.
- **Cached copies:** a test shows that they are deleted after the iOS sheet returns. That every receiving app has read the file by then is an assumption.
- No performance figure on a phone. In Node, tests hold the round list for 500 customers and 20,000 lines under 0.4 s and planning a reminder over them under 0.15 s; a phone is slower.
- No competitor was installed, and no user has seen the app. Demand is not validated.
- The reminder lines were read by their writers only. CB-19 is open.
- The review steps in `store.config.js` were not followed on a device.
- `release:check` was not run, and there is no evidence file.
- English only.

## Speed claim

A stop is booked in 8 touches or fewer when up to six crates move in total, or when the drop repeats the last delivery and up to five crates come back. Tests try every such split. Outside that it takes more: 2 out and 2 back on two types take 10; 12 out, 10 back, 6 out and 4 back take 16, or 10 when the drop repeats the last delivery. Touches were counted by the code, not on a phone, and the 15-second target is not measured.

## Open points

1. **Look-alike risk (Apple 4.3), for a person to judge.** Screens, controls, listing and site pages were written for this app. These plumbing files still have the same structure as Shelfdue's: `app/_layout.tsx` (load, reminder taps, provider, stack), `src/act.ts`, `src/useToday.ts`, `src/services/files.ts`, `src/services/reminders.ts`, the `cell` function in `src/domain/csv.ts`, and the project files (`app.json`, `eas.json`, `package.json`, `tsconfig.json`). The site pages use the shared templates of the site. Only running builds side by side can settle how alike the apps look.
2. One customer's records cannot be deleted, only retired. Removing data means deleting the app. The privacy page says so.
3. Records that could not be read can be saved as a file, but the app cannot repair or restore that file.
4. A half-counted slip is kept in memory only. It is lost if the system closes the app.
5. "Same as last" repeats the last stop on which something went out. A later stop that only collected crates is passed over.
6. The search on the Round (from twelve customers) and "Same as last" were not in the first design brief.

## Notes for the release checklist

- Telemetry: `@foundry/telemetry`, one event name (`feature_used`) with constant values. Labels to enter by hand: App Store "Data Not Linked to You": Usage Data (Product Interaction), Identifiers (Device ID). Play: App interactions, Device or other IDs, collected, not shared, encrypted.
- **Limit of the counts:** `csv_exported` and `backup_saved` are counted when the share sheet closes, also when it was cancelled. On Android the system does not report a cancelled text share, so `statement_shared` and `slip_shared` count those too. Read all four as "opened the share sheet".
- Reminders: local only, asked after a booked stop until there is an answer, or when a kind is ticked in Settings. Nothing is scheduled before a yes. The planner's stop after two ignored reminders cannot normally trigger, because one reminder at most is pending and planning runs only while the app is open.
- The site pages are not deployed. Merging to `main` deploys them.
