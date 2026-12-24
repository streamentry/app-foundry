# Coreturn: what was checked and what was not

2026-12-25, launch-factory run of 00:30, worktree on branch `launch/20261225-coreturn`, base `976e18e5`. **Stage: building.
Not release-ready.** `QA-checklist.md` is the master plus CT-01 to CT-43. No case is ticked and no rubric has a score.

## Ran, with results

On the code after the fixes for the review below. Logs are in `/Volumes/SSD/app-foundry-builds/coreturn/logs/`.

- App tests: 94, all pass. They cover days and clock changes, money, every step and every refusal, risk, the drop-off
  run, closed cores, the statement, CSV with formula protection, backup and 18 kinds of damaged backup, nudge rules and
  lines, contrast, listing limits, and the App Review steps as rules. They also run the real storage, action, nudge and
  file code in Node against a pretend phone with a real SQLite. **No test renders a page.**
- Type check of the app: no errors.
- Repository `check`: exit 0, no failed test. `lint`: exit 0. `doctor`: exit 0. Six Expo packages are excluded from
  `doctor` in `package.json`, as in sibling apps.
- Prettier passes on the app, the icon sources and the site data and content files. `npm run format:check` for the
  whole repository fails with 2,854 files. Among the files touched here only `docs/ideas/top-250.md` and
  `docs/release-queue.md` fail; both already failed on the base commit. The `.astro` pages have no Prettier plugin.
- JavaScript bundles (`expo export`) for iOS and Android: exit 0. Built without telemetry configuration; a search found
  no telemetry key or endpoint in them. This shows that Metro bundles the app, not that it runs.
- Site: `site:build` exit 0 and `site:verify` "138 pages, 137 indexable, all checks passed", with Node 24.22.2. The first
  build failed because the page had no question about the price; that was added. Not deployed.
- The app icon, the Android foreground, the notification icon and the social card were looked at as pictures.

## Written test-first

- Seen failing first, as whole files because the modules did not exist: `day`, `money`, `steps`, `board`, `papers`,
  `nudges`, `look`, `keep` and `tag`. No single assertion of these was seen failing on its own.
- Seen failing one by one: the tests for undoing a move, asking before a step back, the receipt in the spoken tag and a
  half-typed window, all from the review.
- Written after the code: `listing` and the test that compares the nudge lines with `DESIGN.md`.

## Not done, not verified

- **The app has never run.** The simulator tool refused this schedule-started session at 00:31. Nobody has seen a page,
  in any theme, text size or language direction. Every statement about layout is an intention.
- No native build and no signed build. No real notification, permission question, share sheet, file picker, calendar,
  haptic or rating prompt.
- No VoiceOver, TalkBack, right-to-left, large text, landscape, tablet or small phone check.
- No performance figure on a phone. In Node, 5,000 cores are added up and sorted in under 0.25 s.
- No rival was installed. No mechanic has seen the app. Demand is not validated.
- The name is not cleared: one web search, no trademark search.
- The nudge lines were read by their writer only (CT-20 is open).
- `release:check` was not run and there is no evidence file. No store was contacted.

## Independent review

One pass by a separate reviewer over the first version, code only: no critical, 1 high, 6 medium and 9 low findings. All 16
were worked on. The most serious was an Undo on the board that could have taken back a later hand-over or credit. **The
fixes have not been reviewed again**, and most of those on pages have no automatic test.

## Known limits and open points

1. **English only.** Below the repository's goal for languages. Words stand in the pages, `src/logic/words.ts` and
   `src/logic/nudge-lines.ts`, with English plurals built in.
2. **"Backup file last made or restored"** and the counts `backup_shared` and `csv_shared` mean that the share sheet was
   opened. The phone does not say whether a file was kept. On Android the same is true of `statement_shared`.
3. **Android nudges after travel.** Android takes a moment in time, not an hour on the wall. After a change of time zone
   a waiting nudge can come outside 8:00 to 20:00 until the app is opened again.
4. A nudge counts as answered when the app is opened within 48 hours of it, for whatever reason.
5. Nudges name the part, the supplier and the sum on the lock screen. Settings and the privacy page say so.
6. One currency per phone. Nothing is converted.
7. With three digits after the point, "1,234" is read as 1.234, not as one thousand.
8. A purchase day that is changed moves the return-by day only while the supplier's window is the choice.
9. Damaged records that were put aside can be sent out, but the app cannot repair, restore or delete them.
10. A CSV cell with a receipt like 0012 is quoted, but a spreadsheet may still show it as 12.
11. The leaning face on Android (`sans-serif-black`, italic) depends on the maker's fonts.
12. A core that was refused after the hand-over is closed as lost; there is no way to note a second attempt except Step
    back.

## Likeness to its siblings (Apple 4.3)

Share of 8-token sequences of this app's `app/` and `src/` that also occur in the sibling
(`npm run likeness -w @foundry/coreturn -- crateback skeinlot`): **Crateback 9.7%, Skeinlot 9.8%.** Before the fixes for the
review also Shelfdue 7.2%, Furrowlot 7.3%, Hatchpar 6.3%. Closest files: `src/keep/review.ts` (67%, two lines around the
shared package), `src/phone/papers.ts` (42% with Skeinlot), `src/ui/style.ts` (33%), `src/views/Empty.tsx` (33%),
`src/logic/day.ts` (29%), `app/_layout.tsx` (26%). `app.json`, `eas.json`, `package.json` and `tsconfig.json` were made from
Skeinlot's, and the site pages use the site's shared templates.

Whether the apps look alike can only be judged on running builds side by side (CT-42).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose
  Analytics. No tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted.
- One telemetry event, `feature_used`, with constant feature names.
- One new symbol in `@foundry/icons`: `storefront`. No new dependency for the repository.
- Merging to `main` deploys the site pages.
