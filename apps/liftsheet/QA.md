# LiftSheet QA

Record only what was actually run. Screenshots go in `qa/`. All steps on iOS and Android, light and dark.

## Automated (run before every build)

- `npm test -w @foundry/liftsheet`: money, labor and markup rounding, estimate totals per decision, the decision state
  machine including every rejected transition, grading rules, home search/filter combinations, never-reused numbers,
  VIN check digit, form parsing, CSV escaping, backup round-trip and rejection, PDF escaping, palette contrast.
- `npm run typecheck -w @foundry/liftsheet`, ESLint on `apps/liftsheet`,
  `node scripts/check-pro-vertical-apps.mjs liftsheet`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run and empty states

- [ ] Clean install: home shows a car symbol, "No inspections yet", the "Set your shop rate" card and the button "New inspection".
- [ ] Set up shop: business name, labor rate 120.00, markup 25, USD, miles. Save. The card disappears.
- [ ] Rate "-5", "1.234" or "abc": rejected with a clear message, nothing saved. Currency "US": rejected.
- [ ] Comma-decimal device language: "120,50" and "12,5" are accepted; amounts display with the device separator.

### Vehicle and numbering

- [ ] Home board counters filter: tap OPEN shows only open inspections with a checkmark and "X of Y"; tap OPEN again shows all; tap AWAITING DECISION shows only vehicles with pending lines; VoiceOver/TalkBack announces button, count and selected state.
- [ ] Home search: open with the header search key, search by number (LS-0003), year/make/model, plate, VIN, customer and formatted phone digits; X clears the field; no matches shows "No matching vehicles" with Clear filters; the count is a live region.
- [ ] New inspection with nothing entered: rejected ("Add at least a make, model, plate or VIN"). With only a plate: saved.
- [ ] Year "20x9" and odometer "84,200" are rejected. Odometer shows in the chosen unit.
- [ ] VIN 1M8GDM9AXKP042788: no warning. Change the last digit: the warning "Check digit does not match — verify the VIN"
      appears with a warning symbol and the vehicle still saves. A 16-character VIN shows no warning.
- [ ] The first inspection is LS-0001. Delete the second (confirm): home lists the skipped number and the next is LS-0003.
- [ ] Phone shows Call and Text keys on the sheet; they open the phone and messaging apps with the number (and the figures for Text).

### Inspection sheet

- [ ] Ten starter systems, all NOT GRADED. Tap OK, WATCH, FIX: the pill indicator slides 140 ms with a selection haptic; with
      Reduce Motion it jumps. Each pill shows a symbol and a word.
- [ ] Largest text size: the control wraps into a labelled list and state words never truncate.
- [ ] Rename a system, add a note, add a system, remove a system (confirm; its lines are erased with a warning).
- [ ] WATCH or FIX shows "Add line". OK and NOT GRADED do not. A system with lines refuses OK with a clear message.
- [ ] The grade bar and counts match the grades; the home card matches.

### Estimate lines and totals

- [ ] Labor 1:30 at 120.00 reads 180.00 with the formula "1:30 h × $120.00/h = $180.00". Labor 0:50 at 95.00 is 79.17.
- [ ] Part 2.5 at 10.00 with markup 25 is 31.25. Fee 35.00 and sublet 250.00 are single-amount lines.
- [ ] Labor "1:60", "0:00", "1.5" and quantity 0 are rejected. The live line total shows a dash until the text is valid.
- [ ] A vehicle tax rate of 8.25 on a 246.25 subtotal gives tax 20.32 and total 266.57. Blank tax shows no tax line.
- [ ] A general line (no system) can be added from the estimate screen.

### Decisions

- [ ] Approve a line: name prefilled with the customer, date today, method In person. Save: success haptic, line moves to
      Approved. "Approval record — not an electronic signature" is shown.
- [ ] Decline a line: an alert asks first; the line moves to Declined and stays on the sheet.
- [ ] A decided line cannot be edited or deleted. Reopen (confirm) returns it to Awaiting and clears the record.
- [ ] Approved, declined and awaiting totals are separate, each with its own tax. The pinned total excludes declined lines.
- [ ] Recording a decision on a line takes under 15 seconds.

### Done, delete and share

- [ ] Mark done, then Reopen. Delete (confirm) returns to home and keeps the number as skipped.
- [ ] Share report: PDF with grades in words and notes. Share PDF on the estimate: formulas, decision records and separate totals.
- [ ] Notes or names containing `<b>`, `&` and quotes appear literally in the PDFs. Text customer opens the message with the figures.

### Settings, backup, restore, delete

- [ ] Business name and contact save and print on the PDFs. Privacy and Support links open.
- [ ] Export CSV opens the share sheet; a note `=1+1` opens as text; no cell starts with a minus.
- [ ] Backup, delete all, restore: inspections, grades, lines, decisions and skipped numbers return. The next number never
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.
      goes backwards. A malformed or edited file is rejected with no change.
- [ ] Restore asks for confirmation naming counts. Delete all asks twice. Delete inspection, remove system and delete line ask once.

### Recovery and errors

- [ ] Corrupt the database file (test build): home shows the recovery panel, "Save copy" opens the share sheet, "Reset records" asks twice.
- [ ] Force a storage error (low disk): a banner appears and nothing is half-saved.

### Accessibility and layout

- [ ] VoiceOver / TalkBack: vehicle cards read name, number, status, counts and awaiting lines; each grade pill reads the system
      and the word; status is always a word; buttons and fields are labelled.
- [ ] Largest Dynamic Type / font scale: the 34pt estimate total shrinks instead of truncating; forms scroll; footers stay above the keyboard.
- [ ] Dark mode: grades, tags and totals stay legible. Targets are at least 44pt on iOS and 48dp on Android.
- [ ] RTL language: layout mirrors; the pill indicator moves the right way. iPad and landscape: content column stays at most 720pt.

## Results

| Date       | Build                                                     | Device                            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------- | --------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-05 | JS bundle only (`expo export --platform ios`)             | none                              | Bundles. No device or simulator run yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-12-16 | Release simulator build (`xcodebuild`, JS entry-27bbc77…) | iPhone 17 Pro simulator, iOS 26.5 | Build succeeded; seeded 4 inspections (3 open, 4 pending lines). Captured home-light/home-dark and filtered-search light/dark with search "honda" + Awaiting decision selected showing "1 of 4" and checkmarked active cell to `/Volumes/SANDISK-Data/app-foundry-builds/liftsheet/qa/`. Filtered state used a temporary initial-state change for headless capture; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 300-vehicle performance run yet. |
