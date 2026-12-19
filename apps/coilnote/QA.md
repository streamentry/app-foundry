# CoilNote QA

Record only what was actually run. Put screenshots in `qa/`. Everything below is a manual script; none of it has been
run on a device yet.

## Automated (run before every build)

- Home unit search: `npm test -w @foundry/coilnote` covers `matchesQuery` and grouped filtered results by label, site, make, model and serial.
- `npm test -w @foundry/coilnote`: unit conversion and rounding, strict number entry, formulas against hand-computed
  values, status boundaries, partial input, summaries and grouping, CSV escaping, backup round trip and rejection,
  palette contrast in both themes.
- `npm run typecheck -w @foundry/coilnote`, ESLint on `apps/coilnote`, `node scripts/check-pro-vertical-apps.mjs coilnote`.

## Device script (iOS and Android; light, dark and iPad)

### First run and empty state

- [ ] Clean install: home shows "Add the first unit you service", no list, one primary button "Add your first unit".
- [ ] The copy "Use your gauge's saturation reading and the equipment manufacturer's targets." is visible.
- [ ] No network prompt, no notification prompt, no permission prompt at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.

### Unit form

- [ ] Add a unit with only a label: saves; with an empty label: shows "Unit label is required".
- [ ] Kind and metering choices are announced as radio buttons; selecting gives one light haptic.
- [ ] Targets: superheat target without tolerance shows "Enter the tolerance too, or clear the target" and Save refuses.
- [ ] Split minimum above maximum is refused. Leaving all six blank saves with no targets.
- [ ] Edit an existing unit: fields and targets prefill in the current unit (°F and °C).
- [ ] Delete unit: confirmation states how many visits go with it; Cancel changes nothing.

### Check (the core flow)

- [ ] Open a unit, New check. Enter suction sat 41, suction line 52: superheat reads 11.0 with
      "52.0 − 41.0 = 11.0 °F" and its formula underneath; the result crossfades (instant with Reduce Motion on).
- [ ] Enter liquid sat 105, liquid line 96: subcooling 9.0. Return 78, supply 60: split 18.0.
- [ ] With a superheat target of 12 ± 5: 11.0 shows WITHIN TARGET; change the line temp to 60 and it shows HIGH; to 45, LOW.
- [ ] No target on the unit: the word is NO TARGET SET and the number and working still show.
- [ ] Partly filled: only line temp entered shows "— needs suction sat temp" and no number.
- [ ] Negative sat temp (-3): working reads "52.0 − (−3.0) = 55.0 °F". The keypad offers a minus key on both platforms.
- [ ] Invalid input ("1e2", "41.55", "abc"): inline error under the field, Save stays disabled, value is not coerced.
- [ ] "41,5" (comma) is read as 41.5 on a comma-locale device.
- [ ] iOS: a Done accessory appears above the numeric keyboard and dismisses it.
- [ ] Save: success haptic once; the modal closes; home and the unit show the new visit. Android back dismisses the modal.
- [ ] Time a full check on a unit that exists: under 60 seconds, results identical to a hand calculation.
- [ ] A second check shows "LAST VISIT" baseline figures above the panels.
- [ ] Future dates cannot be picked.

### Home, history and visit detail

- [ ] Units are grouped by site; units without a site fall under "No site" last; each row shows last visit date, SH and SC with status words.
- [ ] Home Find a unit searches label, site, make, model and serial, keeps only matching site groups, shows "Showing X of Y units", Clear resets, and no matches shows No matching units with Clear search; VoiceOver/TalkBack reads search and live count.
- [ ] New check from home opens the unit picker; search filters by label, site, make, model and serial; choosing a unit opens the check.
- [ ] Unit screen: details, your targets, visit list (FlashList) newest first.
- [ ] Visit detail is read-only: every figure with formula and working, notes, target snapshot note, Share as text opens the share sheet with the text.
- [ ] Delete visit asks for confirmation.
- [ ] Change a unit's targets afterwards: earlier visits keep their original status words.
- [ ] 300 units and 3,000 visits (import a generated backup): home scrolls without visible dropped frames; record times against `DESIGN.md` budgets.

### Settings, units, export, backup, restore, delete

- [ ] Switch °F to °C: every screen converts; "52.0 °F" becomes "11.1 °C"; working still adds up by hand.
- [ ] Export readings (CSV) opens the share sheet; open the file in a spreadsheet: header row, one row per visit, a note starting with `=1+1` is shown as text, a negative number stays numeric.
- [ ] Save a backup, Delete all records (two separate confirmations, second can be declined), Restore from backup: units, visits and target snapshots return exactly.
- [ ] Restore a hand-edited malformed file (duplicate id, visit for a missing unit, a raw temperature of 41.5 tenths): rejected with a message and nothing changes. A non-JSON file and a file over 16 MB are rejected.
- [ ] Restore asks for confirmation naming the number of units and visits.
- [ ] Privacy and Support links open the site pages. There is no purchase, upgrade or paid-plan wording anywhere.

### Accessibility and layout

- [ ] VoiceOver and TalkBack: each result panel reads as one sentence (figure, status word, formula, working); unit rows and visit rows read fully; fields announce label and unit; errors are announced.
- [ ] Largest Dynamic Type and Android font scale: panels stack, nothing clipped, readouts shrink to fit, buttons stay 44pt/48dp or larger.
- [ ] Dark mode: both panels, rules and status words legible; light mode outdoors in bright sun is readable.
- [ ] Reduce Motion: no crossfade. RTL (for example Arabic): layouts mirror, text aligned to the start.
- [ ] iPad and landscape: low and high panels side by side, content column no wider than 760pt.
- [ ] Status is always readable as a word (WITHIN TARGET, HIGH, LOW, NO TARGET SET), never colour alone.

## Deviations from `DESIGN.md`

- Added a required **unit label** (and a free-text site) to equipment so the home list can name units; the brief lists make, model and serial but no name.
- The "Done" accessory is built with `InputAccessoryView`; temperature fields use the `numbers-and-punctuation` keyboard on both platforms so a minus key is always available.
- Status colour for HIGH and LOW both use the "outside" amber; the words carry the meaning.

## Results

| Date       | Build | Device | Result |
| ---------- | ----- | ------ | ------ |
| _none yet_ |       |        |        |

## Simulator evidence (2026-12-16)

Fresh Release simulator build after `pod update --no-repo-update` + `xcodebuild` (`BUILD SUCCEEDED`), installed on iPhone 17 Pro simulator iOS 26.5 with 5 units across Alder Farm, Maple Street and No site plus 2 visits. Captured `home-light.png`, `home-dark.png`, `filtered-search-light.png` and `filtered-search-dark.png` in `/Volumes/SANDISK-Data/app-foundry-builds/coilnote/qa/`; search state uses query "garage" showing Garage Mini with "Showing 1 of 5 units" (temporary initial query; source restored and final build rebuilt). No physical device, Android emulator, VoiceOver/TalkBack, large-text or 300-unit/3,000-visit performance run yet.
