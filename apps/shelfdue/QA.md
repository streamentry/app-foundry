# Shelfdue: what was and was not checked

2026-12-24, launch-factory scheduled run, in a worktree of `origin/main` (`3fda81a7`). **Stage: building. Not release-ready.** The checklist in `QA-checklist.md` is an unfilled copy of the master plus this app's own cases (SD-01 to SD-22); no rubric has a score.

## Ran, with results

All on the code after the review fixes, unless stated.

- App tests (`test` script of this workspace): 71 tests, 71 passed, 0 failed. 62 existed before the review; the first of them were written before the code they test, which the commit history cannot show. 9 were added for review findings, after the fixes; they were not run against the old code, where the reviewer had reproduced the defects with its own scripts.
- Type check of this workspace: no errors.
- Repository `check` script (types, every workspace's tests, architecture, ideas, store, release, copy, market, site and telemetry checks): exit 0; 3,559 tests counted in its output, 0 failed.
- Repository `lint` script: exit 0.
- `doctor` script of this workspace (`expo install --check`): dependencies up to date, run before the review fixes (no dependency changed since). Six packages are excluded from that check in `package.json`, as in the sibling apps.
- Formatter: the app folder and its site files pass `prettier --check` after the last formatting. The repository as a whole was not checked.
- JavaScript bundles: `expo export` for iOS (3.2 MB folder) and Android (4.2 MB folder) both exit 0. These prove that the code bundles, not that it runs.
- Site: `site:build` exit 0, `site:verify` "123 pages, 122 indexable, all checks passed" (Node 24). Not deployed.
- The catalog entry in `site/src/data/catalog.json` equals what `site:catalog` generates from `store.config.js`; entries of other apps that the generator would also have changed were left as they are on main.

## Not done, not verified

- **The app has never been run.** No simulator, emulator or device; the simulator tool refuses sessions started by a schedule and was not tried again. No screen has been seen, in light or dark, at any size. Every statement about layout in `DESIGN.md` is an intention.
- No native build, no signed build, no notifications delivered, no share sheet or file picker opened, no VoiceOver or TalkBack, no right-to-left layout, no performance figure.
- The condensed heading face on Android, and whether the date keypad fits above the fold on a small phone.
- The App Review steps in `store.config.js` were followed through the code, not on a device. The assembled review notes were not generated (they need the contact variables).
- No competitor was installed; the comparison in `BRIEF.md` is from store listings and search summaries. No user has seen the app. Demand is not validated.
- The note lines were written and read by one author only.
- English only. No translation of the app or the listing.
- `release:check` was not run; there is no evidence file.
- The name was checked with one web search only.

## Independent review, 2026-12-24

One pass by a separate agent, code only, with scripts against the pure modules: 27 findings (3 high, 10 medium, 14 low) and 7 inexact public statements. Fixed in this change, each with a test where the logic is pure:

- A closed batch could not be opened again, so a wrong Pull or Sold out was permanent: Losses now lists the month's closed batches, each opening the batch with its undo.
- The count field rewrote numbers while typing (backspace then 6 gave 16): it now shows what is typed and is put right when typing ends.
- Pulling a few units closed the whole batch without saying so: it now asks first and says what happens to the rest. A partial pull that keeps the batch open is still not possible (open point).
- A corrected date kept answers given for the wrong date: an answer now counts only for the step the corrected date was at on that day.
- Notes could say untrue things (the wrong section for a pull, the product that led by value named as leading by units, "this morning" at 8 pm): figures and names are computed for the delivery day, the hour is limited to 6 to 11, and no line refers to the time of day.
- A note line could be heard twice running: lines now follow on from the last one delivered.
- Four digits could give a date up to ninety days back, so 1 October typed in December became last October: the limit is thirty days, and a date already past asks for confirmation.
- A backup did not carry the price format; it does now and it is applied on restore.
- Reading a long log was quadratic (10,000 batches took 1.9 s in Node): validation is one pass per batch; 3,000 batches with 6,000 entries are covered by a timed test.
- A delete that failed part-way could leave a log pointing at missing parts: the index is removed first.
- Also: the date block grows with large text, the month total shrinks to fit, the suggested sticker is an outline instead of a faded one, the keypad's delete key and Start empty no longer share a symbol, the review prompt is asked only while Walk is in front, retired-only shops with open batches keep their walk, a live product cannot sit in a retired section, the month note is still sent when the app is opened early on the first, the same per cent twice is refused, the price hint matches the price format, Shelf and Losses say when the log is unreadable, CSV files start with a byte-order mark.
- Public text corrected in the site pages, the catalog and `store.config.js`: the final step ("no later than the day before"), what Order less needs, when notifications are asked for, when a year must be typed, what a backup holds, and the review steps.

The fixes were not reviewed again.

## Open points

1. Nothing has been seen running (see above). This alone blocks release.
2. Packs dated year first (common in Japan and Korea) or with month and year only cannot be typed as printed.
3. A pull always closes the batch; a few damaged units cannot be written off while the rest stay open.
4. If the phone's clock was ahead when an entry was made and is then corrected, later entries on that batch are refused until the last one is undone.
5. Tapping the month note opens the app on the tab last used, not on Losses.
6. No Android notification icon is set in `app.json`; ColdHold sets one.
7. The same maker's hand shows next to Furrowlot: three tabs with setup and settings at the top right, a full-width filled button, the unreadable-log card, the order of Settings, an in-app keypad and staying on the form after a save. The storage, file and notification plumbing is shared on purpose. What differs: jobs under aisle markers, date blocks, stickers, the two-step markdown rule, the weekday read-back, the week bars. Whether that is different enough for Apple's 4.3 has to be judged on real screens, side by side.
8. `doctor` and `format:check` for the whole repository were not run.

## Notes for the release checklist

- Telemetry: wired through `@foundry/telemetry` with one event name (`feature_used`) and constant feature values. Labels to enter by hand: App Store "Data Not Linked to You": Usage Data (Product Interaction), Identifiers (Device ID). Play: App interactions, Device or other IDs, collected, not shared, encrypted.
- Reminders: `reminders: true` in `store.config.js`; local notifications only; asked after the first closed batch or when a switch is turned on.
- Site pages exist in the branch and are not deployed; merging the pull request deploys them.
