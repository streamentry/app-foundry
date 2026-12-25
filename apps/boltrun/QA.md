# Boltrun: what was checked and what was not

2026-12-25, launch-factory run, branch `launch/20261225-boltrun`, base `4d3db7da`. **Built in code. Not release-ready.**
`QA-checklist.md` is the master plus BR-01 to BR-41. No case is ticked and no rubric has a score.

## Ran on the final tree

- App tests: 144, all pass. They cover lengths and the pad, the layout (2,000 random jobs in both runs against a checker,
  small plain jobs against an exhaustive search), welt, orders and cost, storage, backup, CSV, the cut sheet, nudges, the
  review counter, colors and words. `tests/pages.test.mjs` operates the real pages in Node over stand-ins for the native
  components, by the names a screen reader would hear.
- Type check, `npm run check`, `npm run lint`, `npm run doctor`: exit 0. Six Expo packages, as in Skeinlot, and
  the three gesture and animation packages are excluded from the version check in `package.json`; those three follow the
  versions that expo-router already brings.
- `expo export` for iOS and Android: exit 0. Output and logs are in `/Volumes/SSD/app-foundry-builds/boltrun/`. This shows
  that Metro bundles the app, not that it runs.
- `npm run site:build` and `npm run site:verify`: exit 0. Not deployed.
- Prettier passes on the files of this change. `npm run format:check` also reads files that failed before it.
- The icon and the social card were looked at as pictures. The tree of the pages was turned into HTML and looked at
  in a browser to find gross mistakes. **That is not the app and no evidence of how it looks.**

## Tests seen failing first

Units, layout and welt before those modules existed; then jobs, keeping, nudges, drawing and cut sheet; then storage. In these
three rounds the failure was the missing module. After the review 22 of 23 new tests in `tests/review.test.mjs` failed on
the reviewed code; the 23rd (number 5) had wrong inputs, was corrected, and then failed on the reviewed `job.ts` too.

## Not done

- **The app has never run.** No simulator, emulator or device, no native build. Nobody has seen a screen.
- No real notification, permission question, share sheet, PDF, file picker, haptic or review request.
- Pan, pinch and glide are untested. A flicker of one frame when a pinch ends is possible.
- No VoiceOver, TalkBack, right-to-left, large text, landscape, tablet or reduced-motion check.
- Performance budgets are not measured. In Node on a Mac a typical preset takes about 3 ms a run, the heaviest cloth we
  could think of with 150 pieces about 40 ms for both runs. A phone is slower.
- No rival was installed, no upholsterer has seen the app, demand is not validated. The nudge lines and the fixes below were read by their writer only.

## The independent review and what came of it

A separate reviewer with its own rule checker laid out 60,000 random jobs and found no broken rule, no overlap and no
wrong refusal. It reported 3 high, 10 medium and 14 low findings.

**Fixed, with a test each** (`tests/review.test.mjs`, same numbers): 1 half-drop layouts far too long; 2 the PDF drawing too small to read;
3 turned pieces not marked; 4 spare repeat where it does nothing; 5 "has grown" after a change of ruler; 6 nudges that could be
false; 7 double taps; 8 cloth half saved with a full shelf; 9 cloth of the same name replaced without a question; 10 a
restore over a damaged entry; 11 lost settings waking nudges; 12 preset lengths without the word typical; 14 leave to turn
making a job longer; 15 stopped nudges not shown; 16 and 17 the pad; 18 welt adding length while strips were free; 19 CSV
with semicolons and invisible letters; 20 a copy explained by itself; 21 slow layouts; 23 where the welt lies; 24 file names; 26 list lines that lead nowhere.

**Fixed without a test:** 22 and 25 (wording), the legend, the words of the brief, and two nudge lines that guessed about customers.

**Not fixed:**

- 13: the app cannot carry a pattern on across a seam or from back to seat. It now says so on the sheet, in Settings, in the
  store text and on the site. For a patterned sofa of several panels this is a real gap.
- 14, second half: removing a piece can still make a layout longer by chance, because the layout is a heuristic.
- 1, remainder: the reviewer's own search, run again after the fix, found no single-line job that is laid too long (1,482
  of 5,292 half-drop jobs before). It still beats whole presets in 37 of 200 half-drop and 17 of 200 straight
  cases, usually by an eighth to three eighths of a yard (before: 75 and 37).
- A finished job that is duplicated and cut again counts as a new job for the review request.
- Pieces on the roll can be smaller than 48 pt until it is zoomed. The list and the zoom buttons are the way round it.

## Known limits

1. **English only**, like Skeinlot and Crateback on `main`, and below the repository's goal for languages.
2. Rectangles only. The welt is counted with one strip width lost per join and strips under 12 inches left out.
3. A job is laid out with a fixed budget of work, so 150-piece jobs get fewer tries than small ones.
4. **Android nudges after travel** come at the same moment, not at the same hour on the wall, until the app is opened.
5. Names of jobs appear on the lock screen. Settings and the privacy page say so.
6. A price keeps the currency it was typed in. To change it, clear the price and type it again.
7. The PDF is made by the phone's own print engine; page breaks between the drawn lengths are unseen.
8. The day of the last backup means that the share sheet was opened. The phone does not say whether a file was kept.

## Nudges

Concept: loose ends found in the owner's own worksheet, with the length that hangs on them. Triggers, rules and samples are in `DESIGN.md`,
all 19 lines in `src/core/lines.ts`. Screenshot of the Settings controls: missing, no build has been run.

## Likeness to the siblings (Apple 4.3)

Share of 8-token runs of this app's code that also occur in the other app:

| Compared with                    | All code | Only `src` and `app` |
| -------------------------------- | -------- | -------------------- |
| Skeinlot                         | 9.4%     | 9.9%                 |
| Crateback                        | 7.4%     | 8.1%                 |
| `apps/ideas/woodworking-cutlist` | 0.1%     | 0.1%                 |

Highest single files: `src/links.ts`, `src/shop/review.ts`, `src/ui/Sheet.tsx`, `src/ui/Controls.tsx`, `src/ui/looks.ts`,
`app/settings.tsx` (22 to 35%): links, the shared review package, page frame, controls, theme hooks, settings. The woodworking
prototype is a form over the shared engine, so a low share there says little. Whether apps look alike can only be judged on running builds (BR-38).

## New here

- Dependencies of this app that Skeinlot does not have: `expo-print` (already used by 17 apps), `react-native-gesture-handler`,
  `react-native-reanimated` and `react-native-worklets`, needed for the roll. All were in the lockfile already.
- Symbols in `@foundry/icons`: scissors, duplicate, target, turn, zoomIn, zoomOut, fit, directionUp.

## For the release

App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose Analytics;
no tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted. One telemetry event,
`feature_used`, with constant names. No telemetry configuration was used here. `release:check` was not run.
