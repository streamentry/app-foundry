# Wingcall: what was checked and what was not

2026-12-25, launch-factory run, worktree on branch `launch/20261225-wingcall`, base `4d3db7da`. **Stage: building. Not
release-ready.** `QA-checklist.md` is the master plus WC-01 to WC-33. No case is ticked and no rubric has a score. Logs are in
`/Volumes/SSD/app-foundry-builds/wingcall/`.

## Update, 25 December afternoon

- The app has now run on simulators (iPhone 17 Pro Max and iPad Pro 13-inch, iOS 26.5), only through `capture-screenshots.mjs`, with demo data. Six screens were seen in pictures: programme, run, suggest, report, papers, home. Three drawing faults on the programme page were fixed (`57a437d1`). Nothing was touched: no drag, button, sheet, PDF or notification has been tried.
- A signed build was made and uploaded. The lines below that say the app never ran or was never built describe the morning.
- Seen and not fixed: the "Not timed" check does not name its act; slivers of hatching above and below a stage-change label; "left" sits low beside the countdown; the right header button is a pill while the back button is a circle; some buttons do not fill their row; iPad is one centred column.

## Ran, with results

- App tests: 179, all pass. They cover the timeline, stage changes, checks, the arranger (also on 300 made-up programmes), the run, the report,
  nudges, the review rule, backup refusals, CSV, papers, words and contrast. They also run the real storage, action, file and
  notification code over Node's SQLite with stand-ins for the native modules, and draw every screen once with stand-ins for the views.
- Tests came first for the logic (82 failing), storage and services (19), look and words (12), the rehearsal rule (2) and the review findings
  (15). The logs are `red-*.log`; the two for rehearsals were seen on the console only. The drawing tests came after the screens.
- Type check of the app: no errors. Repository `check`: exit 0. Repository `lint`: exit 0, no warnings.
- `doctor` for the whole repository: exit 0, **after three more exclusions**, see below.
- JavaScript bundles for iOS (4.8 MB) and Android (5 MB): exit 0, without telemetry configuration; the endpoint is not in them. That Metro
  bundles the app does not show that it runs.
- Site: `site:build` exit 0, `site:verify` 138 pages, all checks passed. Not deployed.
- Prettier passes on the app, the icon sources and the site JSON. `docs/ideas/top-250.md` and `docs/release-queue.md` do not pass; they did not
  before this change either. `.astro` pages have no plugin and were not checked.
- The icons were looked at as pictures.

## Seen, but not on a phone

Rough drawings of the screens were looked at in a desktop browser: the same components with plain HTML in place of the native views and squares in
place of the symbols. This found three faults, now fixed. It says nothing about native layout, fonts, symbols, touch or motion. They are
not screenshots of the app and must not be used as such.

## Not done, not verified

- **The app has never run.** The simulator tool refused the unattended session at 10:36 with "Mobile simulator tools require an attended session,
  and nobody is at this one". No emulator, no device, no native build, no signed build.
- **The drag has never been felt.** Its geometry is tested; the gesture, scrolling at the edges, a possible flicker at the drop and a scroll that starts on
  a grip are not.
- No real notification, permission question, PDF, print, share sheet, file picker, date picker, haptic, keep-awake or review request.
- No VoiceOver, TalkBack, right-to-left, landscape or tablet check. Keyboard offsets assume header heights of 44 and 56.
- No performance figure on a phone. In Node without a compiler for hot code a suggestion takes 70 ms for 40 acts on a desktop; a phone is slower.
- No rival was installed, no teacher has seen the app, demand is not validated, the name is not cleared.
- `release:check` was not run and there is no evidence file. Store records were not looked for.
- The nudge lines were read by their writer only.

## Independent review

One pass by a separate reviewer, code only: 1 critical, 7 high, 11 medium and 9 low findings, and 4 suspicions. All were worked on in this change. 15
got a test that failed first; the rest are on screens. **The fixes were not reviewed again.** The gravest: a new act was saved as timed at 3:00, so
the end time looked certain when nobody had timed anything.

## Known limits and open points

1. **Gesture libraries newer than Expo recommends.** SDK 58 expects gesture-handler ~3.3.0, reanimated 4.7.1 and worklets 0.13.3. This repository
   already installs 3.5.1, 4.8.1 and 0.14.1 for every app, through `expo-router`. Pinning the older ones here would put two copies in one app, so
   the three are excluded from `doctor` in `package.json`. Reanimated's own table lists 4.8 with React Native 0.88. This is the first app here
   that uses them directly: look at it first if a native build fails.
2. **English only.** Below the repository's goal. Words are in `src/strings.ts`, `src/domain/words.ts` and `src/domain/nudgeLines.ts`, with English plurals.
3. The starting change times are guesses, not measurements.
4. A shared paper counts toward the review request when the share sheet closes, also when it was cancelled. The phone does not say which.
   A backup is different: the app asks whether the file is safe.
5. After the app was killed during a run, the undo arrow goes by the recorded times. A Move later from before that cannot be taken back.
6. The programme is locked while it has a run, also a rehearsal. Clear times unlocks it and deletes the report.
7. The timeline draws all acts, up to 120, without recycling, because dragging needs their heights.
8. Nudges are planned while the app is open, three ahead at most. On Android a waiting one keeps its moment, not its hour, after a change of time zone.
9. A programme that crosses a change to or from summer time is not adjusted.
10. A recital begun more than an hour early or three hours late is treated as a rehearsal.
11. `Copy recital` takes what is on the page; the original keeps what was saved.

## Likeness to its siblings (Apple 4.3)

Screens, interaction, storage and words were written for this app. The project files, the root layout's order of work, the shared site templates and
the way native modules are replaced in tests follow Crateback and Skeinlot. Whether the apps look alike can only be judged on running builds (WC-32).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose Analytics. No tracking. Play:
  App interactions, Device or other IDs; collected, not shared, encrypted.
- One telemetry event, `feature_used`, with constant names: `suggestion`, `run_finished`, `paper_programme`, `paper_call-sheet`, `paper_text`,
  `paper_call-text`, `paper_csv`, `report_csv`, `backup`, `restore`.
- `expo-keep-awake` was already in the lockfile and keeps the screen on while the Run page is open.
