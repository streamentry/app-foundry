# Skeinlot: what was checked and what was not

2026-12-24, launch-factory run, worktree on branch `launch/20261224-skeinlot`, base `3fda81a7`, uncommitted. **Built in
code. Not release-ready.** `QA-checklist.md` is the master plus SK-01 to SK-45. No case is ticked and no rubric has a
score.

## Ran, after the fixes for the first review

- App tests: 140, all pass. They cover the lot check, switching, holds, finishing, the shopping list, whole-stash
  validation and backup, CSV, nudge rules and lines, the sample, finished tasks, words and contrast. They also run the
  real storage, action, file and notification code in Node over a pretend phone with a real SQLite.
- Type check of the app and `eslint`: no findings.
- Repository `check` and `lint`: exit 0.
- Dependency check of this app (`expo install --check`): up to date. Six Expo packages are excluded from it in
  `package.json`, as in sibling apps.
- Site: content check passes; built and verified on a temporary copy of `site/` with Node 24.22.2 (123 pages, all
  checks passed). Not deployed.
- Prettier passes on the app and its site JSON. The `.astro` pages have no Prettier plugin and were not checked.
- The icon and the social card were looked at as pictures.

## Not done

- **JavaScript bundles export (2026-12-24, 18:50, head `65fc499c`).** `expo export` for iOS and Android ended with exit 0;
  output and logs are in `/Volumes/SSD/app-foundry-builds/skeinlot/`. This shows that Metro bundles the app, not that it runs.
- **The app has never run.** No simulator, emulator or device. Nobody has seen a screen, in any theme or text size.
  Everything said about layout is an intention.
- The repository-wide `doctor` was not run, only this app's.
- No native build. No real notification, permission question, share sheet, file picker, haptic or review request.
- No VoiceOver, TalkBack, right-to-left, large text, landscape or tablet check.
- Performance budgets are not measured. In Node, 300 yarns, 900 lots and 100 projects are worked out in under 0.25 s
  for all three front pages together; a phone is slower.
- The fixes below have not been reviewed again. The nudge lines were read by their writer only (SK-21 is open).
- No rival was installed, no knitter has seen the app, demand is not validated.
- The App Review steps are tested as rules (`tests/words.test.mjs`), not followed on a screen.

## Fixed after the first independent review

Tests: `tests/promises.test.mjs` (rules) and `tests/phone.test.mjs` (state and services). Items marked "code only" are
on screens and have no automatic test.

1. A lot that covers the whole need is offered although another lot is held (Switch lot); the shopping list agrees.
2. Finishing a project that holds yarn asks: Worked in, or Put back.
3. Store, site and README no longer say that everything comes out as CSV.
4. Asking for less lets the surplus go, smallest hold first.
5. Bought it asks old or new lot when both were offered; a page with added skeins counts as unsaved (code only).
6. A project needs a yarn once; choosing it again opens its amount; a restore refuses a second one.
7. A labeled lot goes before an unlabeled one, and too little unlabeled yarn is mentioned in the answer.
8. A second tap is dropped on every save, hold, use, let go and delete; ids are made once per page. The gate is tested,
   its use on the pages is code only.
9. The sample is known by its rows. Clearing it keeps what the owner added; backups stay truthful about it.
10. A missing name, a missing lot and a wrong amount are explained at the field (code only).
11. A place filter always has its chips (code only).
12. Dye lots wrap and are read aloud (code only).
13. A restore refuses a hold on a one-lot need whose first lot is unknown.
14. On iOS a nudge follows the clock on the wall.
15. No nudges while settings could not be read.
16. Nudge history from the future is ignored.
17. Formulas behind line breaks, and dye lots like 0912, 1E5 or 3-12, stay
    text in CSV.
18. Yarn from several lots is not called one lot.
19. Search covers places.
20. Wording, spelling and the privacy list.

Also added: a leftover ball by weight, Duplicate yarn, the day of the last backup.

## Known limits and open points

1. **English only.** Below the repository's goal for languages. All words are in `src/strings.ts` and
   `src/domain/nudgeLines.ts`, with English plurals built in, so translating needs more than swapping text.
2. **Shopping list.** Skeins that would cover an older project are not counted again for a newer one. A project that is
   short still takes what the shelf has, mixed lots included.
3. "Or 9 from one new lot" is left out on screen for a begun project, because the finished part stays in the old lot. The
   CSV still has the figure in its last column.
4. The used amount of a need cannot be lowered. The way round it is in the support page.
5. A project page looks at its own needs only, so two projects can both read "One lot covers it" until one of them holds.
6. The last five versions of the stash stay on the phone, so deleted entries remain for up to five more changes. The
   privacy page says so.
7. A damaged version can be sent out as a file, but the app cannot repair or open that file.
8. Nudges are planned only while the app is open, so there is never more than one unanswered nudge between two visits.
   The fortnight's pause therefore needs two visits that came more than two days after a nudge.
9. **Android nudges after travel.** Android takes a moment in time, not an hour on the wall. After a change of time zone a
   nudge that is already waiting can come outside 8:00 to 21:00, until the app is opened again.
10. The offset that keeps the foot of a form above the keyboard uses assumed header heights (44 and 56).
11. Feature counts for sharing (`list_text`, `list_csv`, `csv`, `backup`) and the day of the last backup mean "opened the
    share sheet". The phone does not say whether a file was really kept.
12. A dye lot that looks like a number or a date gets an apostrophe in the CSV. Some spreadsheets show it.
13. When an amount is lowered below what is held, the surplus is freed without a message.
14. A made-up yarn or project that own entries belong to stays after Clear sample, and is then treated as the owner's.

## Likeness to Crateback (Apple 4.3)

Share of 8-token sequences of this app's code that also occur in Crateback: **8.2%**, before the rewrite 9.5%. Settings,
the page for an unreadable stash, the nudge service, the pressable controls, the review answers and the support page were
rewritten in their own structure. These files still follow Crateback's most:

- `src/state/review.ts` (67%, two lines around the shared package)
- `src/ui/look.ts` (32%), `src/ui/Page.tsx` (30%), `src/domain/measure.ts` (29%), `app/_layout.tsx` (22%),
  `src/views/Masthead.tsx` (21%): theme hooks, scroll page, reading a number, start-up
- `tests/support/phone.mjs`, `tests/support/swap.mjs`, `tests/look.test.mjs` (25 to 28%): how native modules are replaced
- `app.json`, `eas.json`, `package.json`, `tsconfig.json`: made from Crateback's
- The site pages use the site's shared templates

Whether the apps look alike can only be judged on running builds (SK-35).

## For the release

- App Privacy, by hand: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID), purpose
  Analytics. No tracking. Play: App interactions, Device or other IDs; collected, not shared, encrypted.
- One telemetry event, `feature_used`, with constant feature names. No telemetry configuration was used here.
- `release:check` was not run; there is no evidence file.
