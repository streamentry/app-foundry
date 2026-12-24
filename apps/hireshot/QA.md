# Hireshot: what was checked and what was not

2026-12-25, launch-factory run of 02:30, worktree on branch `launch/20261225-hireshot`, base `4d3db7da`, code commit
`79ac116d`. **Stage: building. Not release-ready.** `QA-checklist.md` is the master plus HS-01 to HS-44. No case is ticked
and no rubric has a score.

## Ran, with results

Logs are in `/Volumes/SSD/app-foundry-builds/hireshot/logs/`. Node 24.22.2.

- App tests: 100, all pass. They cover every step of a hire and every refusal, pairs and progress, sums, days, nudge rules
  and lines, the rating rule, contrast, the report, CSV with formula protection, 24 kinds of damaged backup index, and
  listing limits. The real storage, picture, backup, report and notification code runs in Node against stand-ins for the
  native modules, with a real SQLite. **No test renders a page, and no test touches a camera.**
- Type check and ESLint of the app: no errors.
- Repository `check`: exit 0, 4,098 tests passed, 0 failed. `lint`: exit 0. `doctor`: exit 0 for the whole repository
  (six Expo packages are excluded in `package.json`, as in sibling apps).
- Prettier passes on the app and the site data and content files. `npm run format:check` for the whole repository exits 1
  with 2,854 files; none is in the app. Of the files touched here `docs/ideas/top-250.md` and `docs/release-queue.md` are
  among them, and both are unformatted on `origin/main` too. The `.astro` pages have no Prettier plugin.
- JavaScript bundles for iOS and Android: exit 0, without telemetry configuration. They hold no telemetry key and no demo
  picture. This shows that Metro bundles the app, not that it runs.
- `site:build` exit 0, `site:verify` "138 pages, 137 indexable, all checks passed". Not deployed.
- The icons, the social card, the demo pictures, and the report page printed to PDF by desktop Chrome were looked at. That
  is not the PDF that a phone makes.

## Written test-first

- Seen failing first as whole files, because the modules did not exist: `hire`, `pairs`, `words`, `papers`, `box`,
  `nudges`, `review`, `look`, `shelf`, `carry`. No single assertion of these was seen failing on its own.
- Seen failing one by one, from the review: a hire that could not be read back, the backup that could not be restored, the
  damaged record coming out of a backup, and the time of a picture.
- Written after the code: `demo`, `listing`, plain file names, the picker's copy, and the refusal to add a deposit to a
  cleared hire.

## Review

One pass over the whole diff by the author, code only. **No independent reviewer has read it.** Found and fixed:

1. High. A hire with a date outside the accepted range would have been saved and then been unreadable at the next start.
   Nothing is written now that could not be read back, and the pickers are limited to 2000 to 2099. Test, red first.
2. High. A hire whose record is damaged was silently left out when its backup was restored, the one time it is needed. It
   now comes back beside the damaged record, under a new id. Test, red first.
3. Medium. A backup beyond the limits of the reader would have been shared and refused later. It is read back before the
   share sheet opens. Test, red first.
4. Medium. The time of a picture was taken after it had been made smaller. It is now the moment before. Test, red first.
5. Medium. Opening the camera from a pair that had been skipped jumped on to another view. Code only.
6. Medium. On a cleared hire a new deposit would have reopened it. Refused. Test.
7. Low. The picker's own copy of a backup stayed in the temporary folder on iOS. Test.
8. Low. Decoded pictures were left to the garbage collector. Released at once. Code only.
9. Low. Leaving in the middle of a restore. The page stays until it is done. Code only.
10. Low. DESIGN.md promised one column for very large text and the pairs ignored it. Code only.

## Not done, not verified

- **The app has never run.** Every statement about layout, and about how the ghost lines up, is an intention.
- The camera, the permission question, the torch, the share sheet, the file picker, notifications, haptics, the PDF made by
  a phone and the rating prompt have never been exercised. No native build exists.
- Whether preview, saved picture and ghost show the same section was only read in the source of `expo-camera` for iOS. For
  Android it was not established. It is the first thing to check (HS-04).
- No VoiceOver, TalkBack, right-to-left, large text, landscape, tablet or small phone check. No performance figure.
- No rival was installed. Nobody who hires equipment has seen it. Demand is not validated.
- The name is not cleared. `release:check` was not run. No store was contacted.

## Known limits

1. **English only.** Below the repository's goal. Words stand in the pages and in `src/core/`, with English plurals.
2. No picture from the photo library, no new view at the return that has no first picture, no video.
3. With the app closed at most six nudges are planned. Two hires due on one day get one nudge between them.
4. A nudge has a fixed moment. After a change of time zone it can come outside 8:00 to 20:00 until the app is opened.
5. Adding the same backup twice brings a hire twice when its record here is damaged, because it has a new id.
6. A picture is encoded twice, by the camera and when it is made smaller.
7. "backup_shared" and its kind count that the share sheet was opened, not that a file was kept.
8. The demo build shows no live camera, so the walk-round cannot be photographed for a store without a real phone.
9. The backup is not encrypted. The app says so.

## Likeness to its siblings (Apple 4.3)

Share of 8-token sequences of `app/` and `src/` that also occur in a sibling, counted once with Coreturn's
`likeness.mjs`: **Coreturn 9.7%, Crateback 8.3%, LiftSheet 4.5%.** Closest files: `src/shelf/review.ts` (two lines around
the shared package), `app/_layout.tsx`, `src/device/tray.ts`, `src/pieces/Buttons.tsx`, `src/pieces/look.ts`.
`app.json`, `eas.json` and `tsconfig.json` were made from Coreturn's. The number understates structure that was only
renamed. Whether they look alike can only be judged on running builds (HS-43).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose
  Analytics. No tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted. Pictures are never
  collected.
- One telemetry event, `feature_used`, with constant feature names.
- Merging to `main` deploys the site pages.
