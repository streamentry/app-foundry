# Patchyard: QA record

2026-12-24. **Not release-ready. The app has never been seen running.** The unattended session that built it was not allowed to use a simulator, emulator or phone. `QA-checklist.md` is unscored and every line in it is marked NOT CHECKED.

## Tests that ran red first

Red means the test was run and failed before the code existed. In each case it failed because the module or function was missing, not because of a wrong result.

| Red first                                                                                                                                                                                                                   | Not red first                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `measure`, `cuts`, `strips`, `block`, `layout`, `cutlist`, `plan`, `progress`, `words`, `backup`, `shelf`, `settings`, `nudges`, `drawing`, `palette`, `scale`; later additions `stepBy`, `freeName`, `lastCut`, `cornerOf` | `review`: passed at once, because it uses the shared policy and `toggleCut`, which already existed. Four cases added after the mutation check, for code that was already there |

The fixes after the independent review have their own red run, below.

Most modules passed on the first run after they were written, so the tests were checked too: in a scratch copy, one rule at a time was broken. The first run caught 32 of 36 changes. Four cases were added, and the last run caught 39 of 39. The mutation script is not in the repository.

The expected cutting numbers were worked out by hand in the test comments. They were not compared with a printed pattern, another calculator or real cloth.

## Checks run

Run on this machine on 2026-12-24.

| Check                                                               | Result                                                                                       |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| App tests                                                           | exit 0, 123 passed, 0 failed                                                                 |
| App type check                                                      | exit 0                                                                                       |
| `npm run check` (repository)                                        | exit 0, no failed tests                                                                      |
| `npm run lint` (repository)                                         | exit 0                                                                                       |
| `npm run doctor` (repository)                                       | exit 0, but run offline: Expo itself says dependency validation is unreliable in that mode   |
| Prettier on the new files                                           | formatted. The `.astro` pages are not covered, because the repository has no plugin for them |
| `expo export`, iOS and Android, without telemetry configuration     | exit 0 for both; 3.2 MB and 3.3 MB of bytecode                                               |
| Launch screen: files made by `expo prebuild`, read and then deleted | image, light and dark color in place. Not built and not seen                                 |
| `npm run site:build`                                                | failed: the default Node 22.14.0 is older than Astro accepts                                 |
| The same site steps with the installed Node 24.22.2                 | content check, build and site verification exit 0; 123 pages                                 |

## Found while reviewing the code, and changed

1. Large quilts of small triangle blocks were drawn as one flat color. They now show a true corner (test).
2. Holding a stepper kept its timer running after the limit was reached. Not seen running.
3. Undo could point at a tick from an older version of the list (test).
4. The reminder offer described one kind of reminder and turned on two. It now names both.

## Independent review, 2026-12-24

A separate reviewer read the code and compared 29,357 random plans with a separate model. No cutting number was wrong. That run was the reviewer's and was not repeated here. Eight findings:

| #   | Finding                                                                                        | State                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Lengths of borders and sashing were not shown                                                  | Fixed in the list and the text export. A changed length now also unticks the line                                                            |
| 2   | A stale editor could overwrite newer ticks or bring back a deleted plan                        | Fixed. Ticks come from the saved plan; an edit made elsewhere is reported; a deleted plan can be saved as new or discarded. Not seen running |
| 3   | A new fabric could inherit the ticks of a removed one                                          | Fixed. Fabric ids are never reused in a plan                                                                                                 |
| 4   | Settings that could not be read were replaced by defaults                                      | Fixed. Nothing is written until a read succeeds; Settings offers "Try again". Not seen running                                               |
| 5   | A backup of more than 500 plans could not be restored                                          | Fixed. Saving, backup and restore share one limit of 500 plans and say so                                                                    |
| 6   | Reminder days and hour did not match `DESIGN.md`                                               | Fixed. Days 3, 8 and 17; the usual opening hour is used when there is one                                                                    |
| 7   | Store and site text said more than the app does; review counters were missing from privacy     | Fixed                                                                                                                                        |
| 8   | Redrawing up to 1,500 views about 11 times a second while a stepper is held was never measured | **Open defect.** Needs a phone                                                                                                               |

Red first, on behaviour: 18 tests in `words` (1), `plan` (2), `progress` (5), `backup` (2), `settings` (3) and `nudges` (5). Where a new function was missing, the test was also run in a scratch copy with the old behaviour behind the new name, so it did not fail only on the import. The editor dialogs, the store and the Settings notice have no tests. The old rule that kept 14 days between reminders about one quilt was removed with its test, because it caused finding 6. These fixes were not reviewed again.

## Known gaps and shortcuts

- If notifications are turned off in the phone's settings, the switches in the app still show on. Nothing is scheduled.
- **Open defect:** holding a stepper redraws up to 1,500 views about 11 times a second. The cost was never measured, so the feedback budget in `DESIGN.md` may be missed.
- Merging to `main` deploys the site pages through the `site-deploy` workflow, although the name is not cleared.
- Binding, border and sashing are each cut from one fabric. There is one border, no wide backing fabric, no shrinkage and no print matching.
- After choosing "Cut triangles large", the list gives the trimmed size for triangle units, not for flying geese.
- Reminder timing was tested in one time zone, without a change to daylight saving time.
- No tests render the screens. The store, services and components have type checks and bundles only.
- The code follows the sibling apps' plumbing: package scripts, `eas.json`, privacy manifest, store configuration, the shape of the store, notification and file services, and the site pages.

## Language

English only, as in Pricerung. The usage-statistics switch has translations in the shared package, but the app asks for English. Nothing else is translated: not the screens, reminders, store text or site pages. Layout uses start and end, but no right-to-left language was tried. **No native speaker reviewed anything**, and the English is an agent draft.

## NOT CHECKED

- [ ] Any screen, on any iPhone, iPad, Android phone, simulator or emulator
- [ ] Layout, light and dark, landscape, large text, keyboard, back gestures
- [ ] The drawings: whether triangles meet, whether gaps show between cells
- [ ] VoiceOver, TalkBack, reduced motion, right-to-left
- [ ] Reminders: permission, delivery, opening a plan from one
- [ ] Sharing, saving a backup to a file and restoring it
- [ ] The system review prompt
- [ ] Telemetry: the switch, sending, and that switching it off stops it, on a configured build
- [ ] Cold start, feedback time, slow frames, memory and download size against `DESIGN.md`
- [ ] Icon and launch screen on a phone
- [ ] Store screenshots: none exist
- [ ] A test block cut and sewn from the list
- [ ] Five target users, and the comparison with the rivals in `BRIEF.md`
- [ ] Human review of the reminder lines and the store text
- [ ] Name clearance for "Patchyard"
- [ ] The state of App Store Connect and Play Console
