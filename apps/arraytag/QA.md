# Arraytag: what was checked and what was not

2026-12-25, launch task, worktree on branch `launch/20261225-arraytag` from `4d3db7da`. **Stage: building. Not release-ready.**
`QA-checklist.md` is the master plus this app's own cases. No case is ticked and no rubric has a score.

**Nobody has seen a screen of this app on a simulator or a device.** The session was unattended, and the simulator tool
refuses those. No native build was made. Everything said about layout, touch and motion is an intention.

## Independent review, 2026-12-25

By an agent that did not write the app, from the code and in Node only. **It saw no screen on a simulator or device.** Logs
and its own model (`model.mjs`) are in `/Volumes/SSD/app-foundry-builds/arraytag/review/`. The model compares the code with
separate rules: 20,000 walks, 2,000 fill runs with skip and undo, 200,000 labels, 1,500 jobs with repeats, 1,296 changed and
294 cut-off backups, 20,000 CSV notes, 3,000 nudge histories over seven time zones, 3,000 review histories. Walks, undo,
positions, serials on resizing, prototype keys, cut-off files, quiet hours, spacing, silence and the review limits held up.

**Found and fixed: 0 critical, 5 high, 11 medium, 7 low.** 17 tests in `tests/independent.test.mjs` were seen failing
first: 11 on what the code did, 6 because the function or file did not exist yet. "Code only" has no automatic test.

High:

1. A second tap on Place landed the beginning offered in the field ("TS44000") as the next module's serial.
2. Scanning the same module twice in a row said nothing, although the site promises it. An old test had that as expected.
3. On Android, Google's ML Kit reads the barcodes and, by Google's own page, sends diagnostics and usage data. No text said so.
   The privacy page does now. The app's switch does not stop it.
4. A serial like WWW.12345 taken out of a link was saved, and then the whole job could not be read at the next start.
5. The sample was left out of backups without a word, also after somebody had worked in it.

Medium:

6. A serial that is already on another job was not noticed.
7. Small batches of a second make were flagged one by one. From five modules on they count as a batch.
8. A backup could put one module on two strings by writing its place as `S/00/1`.
9. A backup with an impossible time was accepted and would have stopped every nudge.
10. Making a face smaller took empty places off their strings without a word. It asks now (the question: code only).
11. On the PDF, string A1 at position 2 and string A at position 12 were both "A12".
12. After a flight east, the same nudge line could come twice in a row on iOS.
13. A module note was lost when the page was left without Save note.
14. Swap, job, face, string and equipment pages lost entries on going back. They ask now (code only).
15. The camera permission would have hidden the app on Google Play from devices without a camera. Seen fixed in the
    generated manifest of the app, not in a merged one of a build.
16. `BRIEF.md` made Sitemark Field Link and SolarEdge Mapper look weaker than their pages say.

Low: 17. labels like DEC-24 or 10:30 became dates in a spreadsheet. 18. A 27th string was refused with "Give it a name first". 19. Correct serial began with an empty field instead of the serial (code only). 20. The empty Strings tray had no symbol (code
only). 21. A refused label in Find had a colour but no symbol (code only). 22. The company name could be lost on leaving Settings
(code only). 23. `DESIGN.md` quoted nudges that are not in the code.

Two older tests were changed: the one that expected number 2, and one whose made-up nudges had days that did not fit their times.

## Ran, with results

Logs are in `/Volumes/SSD/app-foundry-builds/arraytag/`. The figures here are from after the independent review.

- App tests: 129 run, 129 passed. Coverage was not measured again; the first pass gave 97.7% of lines and 91.0% of branches of
  the files the tests load (screens and controls are not among them). They cover the model and run the real storage, change, file and nudge code in Node over a real SQLite with
  stand-ins for the native modules. The tests of the model, storage and
  services were seen failing before the code was written; `tests/look.test.mjs` (colours, sizes) was written along with its code.
- Type check of the app and of `@foundry/icons`: no errors.
- Repository `check`: exit 0, 4,150 tests passed, 0 failed. Repository `lint`: exit 0.
- `doctor` for this app and for the whole repository: exit 0, before the independent review and not run again. Nine packages are left out of it in this app, see Open points.
- JavaScript bundles for iOS and Android (`expo export`): exit 0. That shows that Metro bundles the app, not that it runs.
- `site:build` exit 0; `site:verify` exit 0, "138 pages, 137 indexable, all checks passed".
- Prettier passes on the app, its site JSON and the icon glyphs. The `.astro` pages have no Prettier plugin here and
  `packages/icons/src/registry.ts` and the files in `docs/` were not formatted; they are changed by a few lines only.
- The three icons were looked at as pictures.

## What the smoke test is, and is not

The real screens were bundled with stand-ins for the native components and rendered once in Node, in 166 combinations: two
themes, a small phone with triple text size, a tablet in landscape, a full sample job and links to things that do not exist.
This was before the independent review, which could not repeat it because the script is gone. None threw an error, and each of the 690 pressable elements has a spoken name. It was a throwaway script and is not in the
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
3. **ML Kit on Android.** The Play data safety form has to follow Google's ML Kit disclosure as well as `docs/TELEMETRY.md`.
4. **One place off.** If a module was missed, every later serial is one place off, and the app has no way to shift them. Each
   has to be corrected by hand. Field Link can clear a row and start again.
5. "Use anyway" lands an odd serial, but it stays in the checks until It is right is tapped on its page.
6. The app cannot repair a job that could not be read. It can hand out the raw text.
7. A shared file counts as handed over when the share sheet closes, also when it was cancelled. The phone does not say.
8. Serials that look like numbers get an apostrophe in the CSV. The support page explains it.
9. After travel, a nudge on Android can come outside its hours until the app is opened: Android waits for a moment, not for a
   time on the clock.
10. Making a face smaller and larger again turns places that were switched off back into modules.
11. If the phone's clock was ahead at a hand-over, the job says "still up to date" after later changes until the clock catches up.
12. Some nudge lines fit loosely: "The labels may still be in the van" can come with only a string count to check, and "The office
    has not seen it" when an older copy was sent.
13. A backup does not say that jobs which could not be read are missing from it.
14. English only. The words are in `src/model/words.ts`, `src/model/nudgeLines.ts` and the screens.

## Likeness to Crateback and Skeinlot (Apple 4.3)

Share of the runs of 8 tokens in `app/` and `src/` that also occur in the other app, comments left out. Measured with one script;
it gives 8.4% for Skeinlot against Crateback, which Skeinlot's own QA.md puts at 8.2%.

| Compared                 | Crateback | Skeinlot |
| ------------------------ | --------- | -------- |
| Code, first pass         | 8.1%      | 8.4%     |
| Code, independent review | 10.5%     | 11.2%    |
| Store listing            | 3.1%      | 3.4%     |
| Site: product page       | 2.0%      | 2.6%     |
| Site: support            | 3.4%      | 2.3%     |
| Site: privacy            | 14.0%     | 15.6%    |

The independent review counted with its own script, so the two rows do not compare. Its judgment from the code: a distinct
product. The board, fill run, strings, shape, module, swap and checks have no counterpart in either sibling. Settings, backup,
the nudge question, the "no longer here" page and the home list with a sample follow the same plan as theirs.

Listing and pages are measured in runs of 8 words. The privacy pages share the site's own template and legal wording.
Closest files: `src/keep/review.ts` (67% to both, three lines around the shared package), `src/links.ts` (29% to Skeinlot),
`src/model/days.ts` (26% to Skeinlot), `src/ui/Page.tsx` (25%), `app/_layout.tsx` (23%). `app.json`, `eas.json`, `package.json` and
`tsconfig.json` were made from the siblings' files. Whether the apps look alike can only be judged on running builds (DSN-90).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), for Analytics. No
  tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted. On Android add what ML Kit sends (open point 3). The app keeps no camera picture.
- One telemetry event, `feature_used`, with constant names (`src/ui/useCount.ts`). No telemetry configuration was used here.
