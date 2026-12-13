# Release queue

Written by the `app-foundry-app-improve` cycle. One row per app with a pending release or a founder action. Later runs
read this before choosing an app and update the rows they touch.

## Founder actions (hard stops or information only a person can get)

| Added | What | Why the cycle cannot do it | Exact action |
| ----- | ---- | -------------------------- | ------------ |
| 2026-12-13 | Read the App Review rejections for 13 apps: ampbench, beadmark, bidwalk, cabquote, changeslip, coilnote, coldhold, drytrace, flarecheck, hoistlog, liftsheet, pitchsquare, taillog (all 1.0.0, review submissions in UNRESOLVED_ISSUES) | Apple only shows the rejection text in the App Store Connect Resolution Center; the API gives the state but not the message. Claude in Chrome was not connected during the run. | Open each app in App Store Connect → App Review → the rejected submission, and paste the guideline and message into this file (or reconnect Claude in Chrome so the next run can read them). If the reason is the same for all (for example Guideline 4.3 spam or 2.1), note that once. |
| 2026-12-13 | Expo SDK patch bump (expo 58.1.3, expo-router 58.1.0, react-native 0.88.2, react-native-screens 4.31.0, expo-file-system 58.0.18, expo-sqlite 58.0.19, expo-status-bar 58.0.6) | `npm run doctor` fails on `main` for every app, so no release can pass the gate; expo 58.1.3 was published 2026-12-12 and the machine's 7-day package-age rule blocks installing it until about 2026-12-19. | Unblocked 2026-12-13 by a **temporary** `expo.install.exclude` list (these 7 packages) in each of the 42 workspaces' `package.json`, chosen by the founder; `npm run doctor` passes on the current tested versions. On or after 2026-12-19 a run (or a person) must bump with `npx expo install --fix` per app, **delete every `expo.install.exclude` block**, update the lockfile, run `npm run doctor`/`check`/`lint`, and merge. Builds before then ship the current patch level. |
| 2026-12-13 | Apps without an App Store Connect record: borderbook, careledger, iepbinder, labtrend, paintbid, parentlog, sololedger, sweepproof, unitminute | Records are created in the App Store Connect web UI; Claude in Chrome was not connected. | Reconnect Claude in Chrome signed in to App Store Connect and Play Console, or create the records by hand and put `ascAppId` in each `eas.json`. |
| 2026-12-13 | CertOak has no Google Play Console app | Creating the app in Play Console requires ticking new policy/export declarations, which the cycle may not accept | Create `app.runlumi.tiniapps.certoak` in Play Console (free, same contact details as the other Foundry apps), or reconnect Claude in Chrome signed in so a run can create it once the declarations are already accepted. |

## Pending releases

| App | Version | iOS build / review state | Android versionCode / track | PRs | release:check | Blocker |
| --- | ------- | ------------------------ | --------------------------- | --- | ------------- | ------- |
| acrefolio | 1.0.1 (planned) | not built; 1.0.0 live | not built | app-improve PR (20261213-0013) | not run | `npm run doctor` fails on `main` (Expo patch bump above). Merge the PR once CI is green, then bump to 1.0.1 and release. |
| certoak | 1.0.1 | build 2 VALID; submitted to App Review 2026-12-13, WAITING_FOR_REVIEW (version created via ASC API; listing, screenshots and review contact carried over from 1.0.0) | not built: no Play Console record for `app.runlumi.tiniapps.certoak` | #62, #63, #64 | Release blocked (QA rubrics unscored; device QA and independent review not run, founder waiver 2026-12-12) | Android needs the Play Console record (founder action below). Next run reads the App Review result. |
