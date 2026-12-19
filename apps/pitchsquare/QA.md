# PitchSquare QA

Record only what was actually run. Screenshots go in `qa/`. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/pitchsquare`: units and parsing, plane and job geometry, estimate and tax rounding, CSV
  escaping, backup validation and round trip, PDF HTML escaping, palette contrast.
- `npm run typecheck -w @foundry/pitchsquare`, `npx eslint apps/pitchsquare`.
- `node scripts/check-pro-vertical-apps.mjs pitchsquare`.

## Device checklist (iOS and Android, light and dark)

### First run and empty states
- [ ] Clean install shows "Start a roof job" with the New job action and no jobs.
- [ ] A new job with zero planes shows "No planes yet" guidance and a Totals note; the Estimate segment shows
      "Add prices in your price list" with an Open price list action.
- [ ] Price list empty state offers "Add starter names (no prices)"; the eight names appear with "No price yet".

### Measure
- [ ] Add a 30 ft by 20 ft plane at 6 in 12: factor 1.1180, sloped area 670.82 sq ft, squares 6.71.
- [ ] A second identical plane gives 1,341.64 sq ft, 13.42 squares, 14.76 with 10 % waste, 45 bundles at 3 per square.
- [ ] Rise 0 shows "Flat" and a flat glyph; rise 24 draws a steep triangle that still fits the row.
- [ ] Invalid entries are flagged inline as you type: inches 12 or more, a decimal in the feet box, rise 25, a blank
      length. Saving with an error shows a message and does not save.
- [ ] Linear measures: enter eaves 50, rakes 30, ridges 20, hips 10, valleys 5; starter reads 80.00 ft and ridge cap 30.00 ft.
- [ ] Switch a job to metric: lengths show in metres, the plane form takes one metres box, totals are unchanged.
- [ ] Squares match a hand calculation to 0.01 on three further planes of your own.

### Estimate and PDF
- [ ] Add a price item with a price, add it as a line: the quantity fills from the measurements and the line shows its working.
- [ ] A typed quantity override stays when planes change; clearing it returns to the measured quantity.
- [ ] A line with no price shows "No price" in words and counts as zero; the summary says so.
- [ ] Subtotal, tax and total match a calculator to the cent, including a half-cent tax case.
- [ ] Share estimate PDF opens the share sheet; the PDF shows the measurements, lines, total, validity date and
      "Estimate, not an invoice". Client names with symbols such as < and & print literally.
- [ ] The PDF button is disabled with a hint until at least one line exists.

### Data safety
- [ ] Export jobs (CSV) opens the share sheet; a client named `=1+1` opens in a spreadsheet as text, not a formula.
- [ ] Save a backup, delete all data (two confirmations), restore: jobs, planes, lines, prices and defaults return.
- [ ] A malformed or hand-edited backup is rejected with a message and no change; Cancel on the replace prompt changes nothing.
- [ ] Delete plane, line, price item and job each ask for confirmation; deleting a job also removes its planes and lines.
- [ ] Settings defaults apply to new jobs only.
- [ ] Airplane mode: every screen works; no network prompt appears; the app works fully offline. Anonymous usage statistics wait in a queue and are sent later.

### Accessibility and layout
- [ ] VoiceOver and TalkBack: rows read as one button with all figures; the pitch glyph is skipped; segments read as tabs; errors are announced.
- [ ] Largest Dynamic Type and font scale: plane rows wrap onto more lines without clipping; totals stay readable.
- [ ] Dark mode: every screen and the PDF preview are legible; light and dark both feel intentional.
- [ ] RTL language: rows mirror and nothing is clipped.
- [ ] Touch targets are at least 44 pt on iOS and 48 dp on Android; the numeric keypad appears on measurement fields.
- [ ] iPad and landscape: content column stays at most 720 pt wide.

### Performance (DESIGN.md budgets)
- [ ] With 400 jobs and a 30-plane job on an iPhone SE (3rd gen) and a Pixel 6a: cold start, scrolling, opening a job,
      editing a plane and making the PDF stay inside the budgets.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| | | | Not yet run. |
