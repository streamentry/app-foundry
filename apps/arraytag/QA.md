# Arraytag: what was checked and what was not

2026-12-25, launch task, worktree on branch `launch/20261225-arraytag` from `4d3db7da`. **Stage: building. Not release-ready.**
`QA-checklist.md` is the master plus this app's own cases. No case is ticked and no rubric has a score.

**Nobody has seen a screen of this app on a simulator or a device.** The session was unattended, and the simulator tool
refuses those. No native build was made. Everything said about layout, touch and motion is an intention.

## Ran, with results

Logs are in `/Volumes/SSD/app-foundry-builds/arraytag/`.

- App tests: 112 run, 112 passed; 97.7% of lines and 91.0% of branches of the files the tests load (screens and controls are not
  among them). They cover the model and run the real storage, change, file and nudge code in Node over a real SQLite with
  stand-ins for the native modules. The tests of the model, storage and
  services were seen failing before the code was written; `tests/look.test.mjs` (colours, sizes) was written along with its code.
- Type check of the app and of `@foundry/icons`: no errors. `@foundry/icons`: 160 tests, 160 passed.
- Repository `check`: exit 0, 4,133 tests passed, 0 failed. Repository `lint`: exit 0.
- `doctor` for this app and for the whole repository: exit 0. Nine packages are left out of it in this app, see Open points.
- JavaScript bundles for iOS and Android (`expo export`): exit 0. That shows that Metro bundles the app, not that it runs.
- `site:build` exit 0; `site:verify` exit 0, "138 pages, 137 indexable, all checks passed".
- Prettier passes on the app, its site JSON and the icon glyphs. The `.astro` pages have no Prettier plugin here and
  `packages/icons/src/registry.ts` and the files in `docs/` were not formatted; they are changed by a few lines only.
- The three icons were looked at as pictures.

## What the smoke test is, and is not

The real screens were bundled with stand-ins for the native components and rendered once in Node, in 166 combinations: two
themes, a small phone with triple text size, a tablet in landscape, a full sample job and links to things that do not exist.
None threw an error, and each of the 690 pressable elements has a spoken name. It was a throwaway script and is not in the
repository. It shows no layout, runs no effect and no gesture, and is no substitute for a device.

The page behind the PDF was looked at in a desktop browser at 612 px, before and after a fix. The PDF itself, made by a phone, was not.

## Review pass

A separate pass over the code by the same agent that wrote it, against `BRIEF.md`. **It was not an independent review.** Each
finding got a failing test first (`tests/review.test.mjs`), except where noted.

1. "Fill the rest" began at the top left empty place, so walking up or left it filled one place and stopped. A run over the
   rest now begins at the corner where that way of walking begins.
2. Run on ignored how a string was begun: started from the right, it jumped to the next row. The first two modules now give
   the direction, also from the bottom of a column.
3. A nudge recorded while the phone's clock was wrong held back every later one.
4. A face of 20 rows was drawn taller than a page in the PDF, and wide faces assumed a wider page than Letter.
5. A string label like 1-2 and a model like 5-10 would have become dates in a spreadsheet.
6. The model accepted a second string or face with an id that was taken. A test with 2,000 random actions found it. The app
   makes its own ids, so users could not have met it.
7. In the camera strip, answering a question took the camera away and brought it back, which forgot the label in the picture
   and would have asked again at once. Fixed in code; no automatic test, needs a device (NAT-91).
8. On the PDF a gap in the roof looked like an empty module. Seen in the browser, fixed, no automatic test.

Suspicions that held up: runs over irregular faces (300 random shapes meet each module once), repeats after a swap and after
taking it back, repeats in a restored file, restore next to a damaged job, CSV read back by a separate parser, nudge spacing,
quiet hours and silence, one completion for each finished state of a map.

## Not done

- No native or signed build, no real camera, notification, share sheet, file picker, date picker, haptic or review request.
- No barcode has been scanned. Whether a phone reads real module labels in sunlight is unknown.
- No VoiceOver or TalkBack, no large text, right-to-left, landscape or tablet on a device.
- No performance figure on a phone. In Node, 600 modules are checked in under 60 ms.
- No rival was installed and no review was read. No installer has seen the app.
- The nudge lines were read by their writer only.
- The steps for App Review in `store.config.js` were not followed on a screen.
- `release:check` was not run. No store was read, no record was created, nothing was submitted.
- Site pages are built and checked here, not deployed. Merging to `main` deploys them.

## Open points

1. **Pinch and pan.** The board is two scroll views with a pinch over them. How they share touches is unknown until tried. The
   zoom buttons do the same job.
2. **Native versions.** `react-native-gesture-handler` 3.5.1, `react-native-reanimated` 4.8.1 and `react-native-worklets` 0.14.1 are
   newer than the ones Expo 58 names (3.3, 4.7.1, 0.13.0). They are the versions that `expo-router` already brings into this
   repository; asking for older ones would put two copies into the app. All three are left out of the `doctor` check in
   `package.json`, next to six Expo packages as in sibling apps. A native build has to prove them.
3. **Camera and Google Play.** The camera permission may hide the app from devices without one (NAT-95).
4. The sample is not in a backup, and says so nowhere in the app.
5. A note on a module is lost when the page is left without Save note.
6. The app cannot repair a job that could not be read. It can hand out the raw text.
7. A shared file counts as handed over when the share sheet closes, also when it was cancelled. The phone does not say.
8. Serials that look like numbers get an apostrophe in the CSV. The support page explains it.
9. After travel, a nudge on Android can come outside its hours until the app is opened: Android waits for a moment, not for a
   time on the clock.
10. English only. The words are in `src/model/words.ts`, `src/model/nudgeLines.ts` and the screens.

## Likeness to Crateback and Skeinlot (Apple 4.3)

Share of the runs of 8 tokens in `app/` and `src/` that also occur in the other app, comments left out. Measured with one script;
it gives 8.4% for Skeinlot against Crateback, which Skeinlot's own QA.md puts at 8.2%.

| Compared                | Crateback | Skeinlot |
| ----------------------- | --------- | -------- |
| Code, `app/` and `src/` | 8.1%      | 8.4%     |
| Store listing           | 3.1%      | 3.4%     |
| Site: product page      | 2.0%      | 2.6%     |
| Site: support           | 3.4%      | 2.3%     |
| Site: privacy           | 14.0%     | 15.6%    |

Listing and pages are measured in runs of 8 words. The privacy pages share the site's own template and legal wording.
Closest files: `src/keep/review.ts` (67% to both, three lines around the shared package), `src/links.ts` (29% to Skeinlot),
`src/model/days.ts` (26% to Skeinlot), `src/ui/Page.tsx` (25%), `app/_layout.tsx` (23%). `app.json`, `eas.json`, `package.json` and
`tsconfig.json` were made from the siblings' files. Whether the apps look alike can only be judged on running builds (DSN-90).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), for Analytics. No
  tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted. The camera collects nothing.
- One telemetry event, `feature_used`, with constant names (`src/ui/useCount.ts`). No telemetry configuration was used here.
