# AmpBench QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/ampbench`: number parsing and rounding, Ohm's law (all six pairs), AWG size parsing,
  circular mils (12 AWG about 6530, 2 AWG about 66,360), voltage drop (100 A, 200 ft, #2 Cu, 240 V = about 7.77 V,
  3.24 %), limit verdicts, sheets, job sheet search/sort, text and CSV export, backup validation, palette contrast.
- `npm run typecheck -w @foundry/ampbench`, ESLint on `apps/ampbench`.

## Device checklist (iOS and Android, light and dark)

### First run and empty states

- [ ] Clean install opens Home with three calculator tiles and "Saved calculations appear here" under Recent sheets.
- [ ] Settings → export, backup and restore work with no records (empty CSV has only the header row).

### Calculators

- [ ] Ohm's law: V = 120 and I = 10 gives R = 12 and P = 1200, with formula and substitution lines. Every pair of
      two fields solves; three filled fields shows "Enter exactly two values"; 0, negative and text show an inline
      message on that field; the decimal keypad accepts a comma where the locale uses one.
- [ ] Voltage drop: 100 A, 200 ft, size 2, 240 V single-phase copper shows about 7.77 V and 3.24 %; with limit 3 the
      tag reads "OVER YOUR LIMIT", with limit 5 "WITHIN YOUR LIMIT". Switching to three-phase or aluminium changes
      the formula line and K. Metres show the feet conversion line. Circular-mil entry works. A drop larger than the
      source voltage shows the explanatory message. A limit above 100 is refused.
- [ ] Circular mils: 12 shows about 6530 cmil; 4/0 and 0000 give the same result; 250 kcmil shows 250,000; 41 and
      100 show the size message. Quick-pick chips fill the field.
- [ ] Tap a result to show its exact value, tap again to hide it.
- [ ] Working lines sit on ruled lines and wrap without overlap at the largest text size.

### Job sheets

- [ ] Job sheets search finds by sheet name, note, saved calculation title and calculator type (for example "feeder" or "voltage drop"); live count reads "Showing X of Y sheets"; Clear resets; no matches shows No matching sheets with Clear search; Sort toggles Recent and Name A–Z; VoiceOver/TalkBack announces selected/live states.
- [ ] Save to a job sheet modal searches existing target sheets by the same fields; no matches shows No matching job sheets with Clear search while New job sheet stays selectable.
- [ ] Save with a new sheet (name required, note optional), then with an existing sheet; Home and Job sheets update
      and the calculator shows "Saved to …".
- [ ] Sheet detail shows each calculation with inputs and working; share as text and as CSV open the share sheet.
- [ ] Edit sheet name and note. Delete a calculation, a sheet and all records each ask for confirmation; delete all
      asks twice.
- [ ] CSV: a sheet named `=HYPERLINK("x")` opens in a spreadsheet as text, not a formula.
- [ ] Backup → delete all → restore round-trips; a malformed or non-AmpBench file is rejected with no change.

### Accessibility and layout

- [ ] VoiceOver / TalkBack: every control has a label; results read "label: value unit"; the verdict is read as words;
      inline errors are announced.
- [ ] Largest Dynamic Type / font scale: no clipped results; fields and buttons stay at least 44pt / 48dp.
- [ ] Dark mode: palette is legible; status is never colour alone.
- [ ] RTL layout (Arabic or Hebrew): headers, units and rows mirror; numerals stay readable.
- [ ] iPad and landscape: content column stays at most 720pt wide.
- [ ] Reduced motion: nothing animates apart from native navigation.
- [ ] Offline (airplane mode): every feature works; the app works fully offline. Anonymous usage statistics wait in a queue and are sent later.

### Performance (record numbers against DESIGN.md budgets)

- [ ] Cold start, input feedback, slow frames, peak memory and download size on iPhone SE (3rd gen) and Pixel 6a with
      200 sheets and 2,000 saved calculations.

## Simulator evidence (2026-12-16)

Existing Release simulator build (`AmpBench.app`, bundle `app.runlumi.tiniapps.ampbench`) with freshly exported JS bundle, installed on iPhone 17 Pro simulator iOS 26.5; seeded 4 sheets and 5 calculations. Captured `sheets-light.png`, `sheets-dark.png`, `filtered-search-light.png` and `filtered-search-dark.png` in `/Volumes/SANDISK-Data/app-foundry-builds/ampbench/qa/`. Filtered state used query "panel" + Sort: Name A–Z (Showing 3 of 4 sheets) with a temporary initial-state change and `/sheets` redirect; source restored. The Pods/lockfile drift was then resolved with `pod update --no-repo-update`, and a fresh native xcodebuild succeeded for the final source (`BUILD SUCCEEDED`). The captured screenshots preceded that fresh build and used the existing binary with the fresh JS bundle; the fresh build now verifies the native project compiles against the current node_modules. Physical device, Android emulator, VoiceOver/TalkBack, large text and 200-sheet performance measurements remain open.
