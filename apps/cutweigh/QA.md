# Cutweigh: what was checked and what was not

2026-12-24, branch `launch/20261224-cutweigh`. **Built in code. The app has never run. Not release-ready, not submitted.**
`QA-checklist.md` is the master plus CW-01 to CW-32. No case is ticked and no rubric has a score.

## Ran, on the finished tree

- App tests: 97, all pass. They cover the sums and rounding, both cost methods, the reasons given in place of a number,
  reuse, comparison, sheet, CSV, backup and refusals, nudge rules and lines, wording, contrast and the listing. The real
  storage, action, file and notification code runs in Node over a stand-in for the phone with a real SQLite.
- Type check of the app: no findings. Repository `npm run check` and `npm run lint`: exit 0.
- Repository `npm run doctor`: exit 0. For this app Expo's version check skips seven packages, see open point 1.
- JavaScript bundles for iOS and Android: exit 0, 3.3 and 3.4 MB. Metro can bundle the app; that does not show it runs.
- Site build and verify with Node 24.22.2 (the default 22.14.0 is too old for Astro): exit 0, 138 pages. Not deployed.
- Prettier passes on the app and the site JSON and TypeScript. The `.astro` pages have no Prettier plugin.
- Icon and launch picture were looked at as pictures, not on a phone.

**Written before the code and seen to fail:** the domain tests, the storage and service tests, the contrast and wording
tests (all of these failed because the modules did not exist yet), and seven tests for the review findings, which failed
on their assertions or on a missing module. The components and pages have no tests of their own.

## Not done

- No simulator, emulator or device. Nobody has seen a screen, in any theme, size or direction. Every statement about
  layout in `DESIGN.md` is an intention.
- No native build. No real notification, permission question, share sheet, file picker, haptic, launch picture or rating
  prompt. No VoiceOver, TalkBack, right-to-left, large text, landscape or tablet check.
- No performance figure. The budgets in `DESIGN.md` are targets.
- No rival was installed, so nothing shows that Cutweigh is better than one. No butcher has seen it.
- The name has not been cleared. No store record was looked for or created.
- The nudge lines were read by their writer only.
- The steps for App Review are tested as sums, not followed on a screen.

## Languages

English only, as in the newest sibling apps. This is below the repository's goal. No translation exists, so none was
reviewed by a native speaker. English plurals and word order are built into `src/words.ts`.

## Code review

One review by a separate agent (code only) reported 11 points: 2 high, 2 medium, 7 low. All were acted on. The fixes have
not been reviewed again.

1. A cancelled share was shown as "Last backup". Settings now says that a file was made and asks to check it was kept.
2. The App Review steps gave a yield of 85.0% where the ticket shows 70.0%.
3. Landscape on a small phone could cut off the pad. Keys are smaller there and the counter scrolls. Not seen.
4. The warning about selling below cost by value was not read aloud. Not tried with a screen reader.
5. A new delivery of a few grams could stop the Reuse page.
6. A test that cannot be reused still offered Start weighing.
7. After lost settings, an unrelated change could turn nudges back on.
8. A name with a semicolon could split a CSV cell in some spreadsheets.
9. A warning named the wrong button.
10. A fast double tap could write or close twice. The rule is tested; its use on the pages is not.
11. The chosen line on Shelf price was not announced.

## Open points

1. **Launch picture package.** `expo-splash-screen` is new to this repository. Expo asks for 58.0.16, published on
   2026-12-22, which the seven-day package rule does not allow yet. 58.0.15 is installed and listed under
   `expo.install.exclude`, as sibling apps do for others. Move to 58.0.16 from 2026-12-29 and drop the exclusion.
2. **Rounded lines and totals.** A total is rounded once, at its end. Lines rounded one by one can differ from it by a
   minor unit when added by hand. Costs by value are shared out so that they do add up.
3. **"Under break-even" compares printed amounts,** so a price equal to the printed break-even is never called too low, even
   if the exact figure is a fraction of a cent higher.
4. Decimals are written with a point everywhere, and thousands are not separated. Both a point and a comma can be typed.
5. A name in one test can be spelled differently from the last one; only case and spaces are ignored. The app does not
   offer to merge names.
6. Android takes a moment in time for a nudge. After a change of time zone, one that is waiting can come outside 8:00 to
   21:00 until the app is opened.
7. A damaged test can be sent out but not repaired in the app.
8. If the phone cannot open the storage at all, the only ways on are Try again and a new install with a backup.
9. A rounded figure can hide a small change: weights in pounds show hundredths, the app keeps grams.

## Files that follow a sibling

Share of 8-token sequences that also occur in Skeinlot, the sibling closest in code: 15.3% overall, before the review
fixes. The others were 6.8 to 10.4%.

| File                                                        | Follows  | Share   |
| ----------------------------------------------------------- | -------- | ------- |
| `src/state/review.ts` (two lines around the shared package) | Skeinlot | 78%     |
| `app/_layout.tsx` (start-up, tapped nudge)                  | Skeinlot | 48%     |
| `src/services/files.ts` (share and pick files)              | Skeinlot | 48%     |
| `src/services/nudger.ts` (one waiting notification)         | Skeinlot | 40%     |
| `src/ui/ask.ts` (system questions, leaving with typed work) | Skeinlot | 40%     |
| `src/domain/nudgeMemory.ts`, `src/domain/nudges.ts`         | Skeinlot | 39, 26% |
| `src/domain/backup.ts` (envelope and refusals)              | Skeinlot | 36%     |
| `app/settings.tsx` (backup, nudge switches)                 | Skeinlot | 30%     |
| `src/domain/days.ts`                                        | Skeinlot | 27%     |
| `tests/support/device.mjs`, `tests/support/hooks.mjs`       | Skeinlot | 34, 38% |

`app.json`, `package.json`, `tsconfig.json` and `eas.json` were made from Skeinlot's. Storage (`src/state/ledger.ts`) has
the same job but another layout: one row per test instead of one document. The site pages use the shared templates.
Whether the apps look alike can only be judged on running builds (CW-15).

## For a release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction) and Identifiers (Device ID), purpose
  Analytics. No tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted.
- One event, `feature_used`, with the constant names `test_closed`, `test_reused`, `sheet`, `csv`, `backup` and
  `restore`. No telemetry configuration was used here, so nothing was sent.
- `release:check` was not run; there is no evidence file.
