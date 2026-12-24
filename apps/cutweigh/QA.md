# Cutweigh: what was checked and what was not

2026-12-24, branch `launch/20261224-cutweigh`. **Built in code. The app has never run. Not release-ready, not submitted.**
`QA-checklist.md` is the master plus CW-01 to CW-38. No case is ticked and no rubric has a score.

## Ran, on the finished tree

- App tests: 113, all pass. They cover the sums and rounding, both cost methods, the reasons given in place of a number,
  reuse, comparison, sheet, CSV, backup and refusals, nudge rules and lines, wording, contrast and the listing. The real
  storage, action, file and notification code runs in Node over a stand-in for the phone with a real SQLite.
- Type check of the app: no findings. Repository `npm run check` and `npm run lint`: exit 0.
- Repository `npm run doctor`: exit 0. For this app Expo's version check skips seven packages, see open point 1.
- JavaScript bundles for iOS and Android: exit 0, 3.3 and 3.4 MB. Metro can bundle the app; that does not show it runs.
- Site build and verify with Node 24.22.2 (the default 22.14.0 is too old for Astro): exit 0, 138 pages. Not deployed.
- Prettier passes on the app and the site JSON and TypeScript. The `.astro` pages have no Prettier plugin.
- Icon and launch picture were looked at as pictures, not on a phone.

**Written before the code and seen to fail:** the domain tests, the storage and service tests, the contrast and wording
tests (all of these failed because the modules did not exist yet), seven tests for the first review and 16 for the
second, which failed on their assertions or on a missing function. The components and pages have no tests of their own.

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

## Second review

An independent reviewer read the code after those fixes. 20,000 random kilogram tickets came out right, and backup, CSV
and nudge limits held. The findings are below with what was done. The fixes were checked by tests, types, lint and
bundles, and **nobody has reviewed them or seen them on a screen**. "Test first" means that a test failed before the fix;
"page only" means that no automatic test covers it.

High:

1. **Pounds did not balance** (1.00 + 1.00 lb was more than 2.00 lb). Fixed at the root, test first: a weight is now kept
   as it was typed, in grams for a kg test and in hundredths of a pound for an lb test, and nothing is converted. 600
   random balanced tickets, half in pounds, leave nothing in the figures, bar, reuse, nudges, sheet, CSV and backup.
   The field is now called `weight`. The backup and storage format stays at version 1, because no version was ever
   released; a file with the old field is refused.
2. New name had no way out. It has Cancel, and the weight typed before is still there. Page only.
3. A double tap on undo removed two lines, and the bin did not ask. Undo is offered only for the line added last on this
   visit and works once per tap; the bin asks. The rule for double taps is tested, its use here is page only.

Medium:

4. Changing a line: the first figure replaces the old weight, and Weigh and Shelf price have a clear key. Page only.
5. Small phones and large text: below 680 pt or above 1.35 times, Weigh has a thinner bar and a smaller balance; the undo
   row left the counter; the growth of the readout, its label, the balance and the warning is capped; the counter scrolls
   in portrait too. By arithmetic a full row of names is visible at 320 x 568 with normal text. **At the largest text on
   that screen the names are only partly visible or have to be scrolled to.** Not seen on any screen (CW-16, CW-33).
6. The listing said that both views show which cuts sell under cost. Now only By weight does, in the listing, the site
   catalog, the sheet, the Costs page and the nudge, which does not fire while By value is chosen. Test first.
7. A ticket with more out than in was ranked. It is kept and marked, and left out of best, worst, trend, suppliers and the
   change since last time. It names no price as too low either. Test first; how the pages say it is page only.
8. Weigh and Shelf price ask before a typed entry is lost. Page only.
9. New test offers items and suppliers from the book. The names and prices of the last test follow from the item. Test
   first for the lists.
10. The weight in of a closed test could be changed. It is refused and the field is locked. Test first.
11. Weigh now rises with the keyboard on Android the same way as the other pages. Page only, not seen.

Low:

12. Tubs of one cut could have different prices. A new or renamed tub takes the price that is there, and a backup with
    split prices is refused. Test first.
13. A cut has a price above zero or none. Zero or the clear key takes the price away; a backup with a cut at zero is
    refused. The reason "every price is zero" is gone, because it can no longer happen. Test first.
14. One test is the subject of a nudge at most once in 30 days, whatever the kind. Test first.
15. No rating prompt while the front page shows a warning. Test first for the rule.
16. (a) A yes that the phone refuses is answered on the ticket, with a way to the phone settings: page only. (b) Prices are
    spoken "per kilogram" on Ticket, Costs, Reuse and Item: page only. (c) The result lines have symbols: page only.
    (d) The day can also be chosen in the system's calendar. The package was already in the repository at this version,
    so nothing new was downloaded; page only. (e) The first answer about reduced motion reaches the pages: page only.
    (f) Arabic-Indic, Persian, Devanagari, Bengali, Thai and full-width figures are read, test first; other scripts are
    not. (g) Yield is weight alone: cuts over weight in, and cuts with by-products beside it. "Cost per saleable unit" is
    now cost per unit of cut. Test first. (h) The size limit is 48 MB and the fullest book in a three-byte script is about
    38 MB. Test first. Opening a file that large on a phone was not tried.

Also done: the claim that a wrong weight is noticed was reworded in the listing, the site, `BRIEF.md` and `DESIGN.md`, and
Weigh offers Close when nothing is left on the block.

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
9. A wrong weight that is smaller than what is left only changes the remainder. The app cannot tell; putting the rest on the
   scale can.
10. Pounds are typed to the hundredth. A scale that shows ounces or thousandths has to be converted or rounded by hand.
11. With By value chosen there is no nudge about prices, also when the whole piece sells for less than it cost. The Costs
    page says so.

## Files that follow a sibling

Share of 8-token sequences that also occur in Skeinlot, the sibling closest in code: 15.3% overall, before the
fixes of both reviews and not measured again. The others were 6.8 to 10.4%.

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
