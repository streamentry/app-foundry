# Coreturn: what was checked and what was not

2026-12-25, launch-factory run of 00:30, worktree on branch `launch/20261225-coreturn`, base `976e18e5`. **Stage: building.
Not release-ready.** `QA-checklist.md` is the master plus CT-01 to CT-49. No case is ticked and no rubric has a score.

## Ran, with results

On the code after the fixes for both reviews below. Logs are in `/Volumes/SSD/app-foundry-builds/coreturn/logs/`.

- App tests: 107, all pass. They cover days and clock changes, money, every step and every refusal, risk, the drop-off
  run, closed cores, the statement, CSV with formula protection, backup and 18 kinds of damaged backup, nudge rules and
  lines, contrast, listing limits, and the App Review steps as rules. They also run the real storage, action, nudge and
  file code in Node against a pretend phone with a real SQLite. **No test renders a page.**
- Type check of the app: no errors.
- Repository `check`: exit 0, no failed test. `lint`: exit 0. `doctor`: exit 0 for the whole repository before the second
  review, and for this app again after it. Six Expo packages are excluded from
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

## First review

One pass by a separate reviewer over the first version, code only: no critical, 1 high, 6 medium and 9 low findings. All 16
were worked on. The most serious was an Undo on the board that could have taken back a later hand-over or credit. The second
review read the result; most fixes on pages have no automatic test.

## Second review

A second, independent reviewer read the committed tree, code only, with randomized checks: no critical finding; money,
dates, steps, CSV quoting and restore held. Ten findings, all worked on. **These fixes have not been reviewed again, and
nobody has seen them on a screen.** "Red" means that a test was seen failing before the fix.

1. High. No nudge ever came for a window of 30 days or more when the app stayed closed, because of the silence after 21
   days. Windows and credits that come due are now exempt, and one of the three planned places is kept for the nearest
   window. The reviewer's table (14, 30, 45, 60, 90 days by 3, 7, 14 days of warning) is a test. Red. Settings, support
   page and design brief say the same.
2. Medium. One nudge a week early and none near the end. There is now a last word the day before the end. Red.
3. Medium. Step back deleted a hand-over day without asking, a double tap took back two steps, and the day in the van was
   overwritten. It asks before every step except the move to the van, refuses when the step has changed, and the original
   day is kept. Red, as a whole file, because the new functions did not exist. The dialog is code only.
4. Medium. A double tap on "In the van" could move the next core. Moves within 500 ms are dropped (`src/logic/pace.ts`).
   Red, in the same file. Its use on the button is code only.
5. Low to medium. One damaged supplier took its sound cores to the attic. They stay under "Unknown supplier". Red.
6. Low. "Riding along" promised money for cores past their window. Those cores are left out. Red.
7. Low. After a flight west across midnight a core could not be closed. The next step takes the last day of the trail when
   that is one day ahead. Red, in the same file as 3. Its use on the pages is code only.
8. Low. The currency mark in Settings was stale after a restore. It is read from the saved settings. The test was written
   with the fix and was not run against the old page.
9. Low. A formula sign behind a semicolon inside a CSV cell gets an apostrophe. Red. It changes such text visibly.
10. Low. "By 14 Jan 2027" had four words. The year now replaces "By". Red, as a whole file.

Limits that remain: with the app closed there are never more than three nudges, so when several windows end only the
nearest is sure of one, and of two that end on the same day only the one with the larger charge is sure to be named.

### Gaps against shop systems, not built

Open product gaps from the reviewer's comparison: no "save and add another" for several cores on one receipt; no batch
credit; no receipt photo; no search by receipt number or part; one credit per core; a refusal after the hand-over closes
the core as lost and takes it off the supplier's statement.

### The reviewer's comparison with the siblings

Close to Crateback: the "Your data" block and the "Help and small print" block in Settings, the restore dialogs, the
pattern of the root layout, the way from list to item to statement, and the pattern of the listing. Close to Skeinlot:
`src/phone/papers.ts` to its `services/copies.ts` (41.7%). The number for likeness counts exact runs of code, so it
understates structure that was only renamed.

Changed after that: Settings has rows under "The only copy is here" and "Who sees what" instead of the two blocks;
restoring is a page that shows both boards instead of dialogs; `papers.ts` was rewritten around one outgoing folder.
**Not changed:** the root layout, the way from supplier to statement, and the listing pattern. Store pictures should lead
with the slab, the bins and the drop-off run.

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
(`npm run likeness -w @foundry/coreturn -- crateback skeinlot`): **Crateback 9.0%, Skeinlot 9.1%** (9.7% and 9.8% before the
second review; at first also Shelfdue 7.2%, Furrowlot 7.3%, Hatchpar 6.3%, not measured again). Closest files:
`src/keep/review.ts` (67%, two lines around the shared package), `src/ui/style.ts` (33%), `src/views/Empty.tsx` (33%),
`src/logic/day.ts` (29%), `app/_layout.tsx` (25%), `src/ui/Page.tsx` (25%). `app.json`, `eas.json`, `package.json` and
`tsconfig.json` were made from Skeinlot's, and the site pages use the site's shared templates.

Whether the apps look alike can only be judged on running builds side by side (CT-42).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose
  Analytics. No tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted.
- One telemetry event, `feature_used`, with constant feature names.
- One new symbol in `@foundry/icons`: `storefront`. No new dependency for the repository.
- Merging to `main` deploys the site pages.
