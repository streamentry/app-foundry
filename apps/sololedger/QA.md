# SoloLedger QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, and with reduce motion on and off. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/sololedger`: half-up tax per line in both modes, quarter totals against hand totals, running
  balance, quarter boundaries for calendar and fiscal starts (leap years included), the OPEN/CLOSED machine and its
  history, entry status rules, closed-quarter locks, adjusting entries, keypad, form parsing, CSV escaping, backup
  round-trip and rejection, report escaping, palette contrast.
- `npm run typecheck -w @foundry/sololedger`, `npx --no-install eslint apps/sololedger`,
  `node scripts/check-pro-vertical-apps.mjs sololedger`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states
- [ ] Clean install: "Set up your ledger" with business name (optional), currency chips and code, and the quarter start
      month. "US" and "U$D" are rejected. Next leads to "Add your first tax rate".
- [ ] Skip starts with no rates. Save rate with an empty name, an empty percent, "101" or "-1" shows a message.
- [ ] After setup, the empty tape shows the receipt symbol, "No entries yet" and one Add entry button (no second button).
- [ ] The pinned quarter shows Income, Expenses and Tax position at 0.00 with the zigzag edge.
- [ ] Simulate an unreadable database: "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Adding entries
- [ ] Keypad: 1 2 . 5 shows 12.5; a third decimal, a second point and a tenth whole digit are ignored; delete steps back.
      On a comma-decimal device (for example German) the key reads "," and the amount shows "12,5".
- [ ] An expense of 120.00 including a rate of 20 (type 2000 bp as "20") shows Net 100.00, Tax 20.00, Gross 120.00 and the working line.
- [ ] 10.00 excluding 8.25 % shows tax 0.83 and gross 10.83. 0.01 excluding 50 % shows tax 0.01.
- [ ] No tax hides the includes/excludes choice. Choosing a rate shows it.
- [ ] Saving without an amount, with amount 0, or without a description shows a message and keeps the form.
- [ ] A typical entry (amount, description, save) takes under 15 seconds.
- [ ] Saving feeds the new line up onto the tape over about 140 ms and the pinned figures count to their new values in
      about 160 ms; with Reduce Motion both are instant.
- [ ] Double-tapping Save adds one entry only.
- [ ] Deleting a rate in Settings does not change any saved line's tax.

### Tape and quarters
- [ ] Lines show date, glyph, description, signed gross and running balance in a monospaced face; expenses show as negative
      (brackets or minus) and VoiceOver reads "Expense" and "minus".
- [ ] After the first entry in an earlier quarter, a torn edge with that quarter's subtotals appears; tapping opens the quarter.
- [ ] At the largest text size each line becomes two rows with the amount and balance below; nothing truncates.
- [ ] RTL layout mirrors correctly (date on the start side).
- [ ] The Quarter screen totals equal a hand total to the cent: income net, expenses net, profit before tax, tax collected,
      tax paid, tax position (collected minus paid). Previous and next quarter arrows work.
- [ ] A fiscal start month of April makes Q1 start 1 April and the label read FY.
- [ ] Close quarter is hidden until the quarter's last day has passed. Closing asks first. After closing, lines are read-only.
- [ ] Add entry dated inside a closed quarter is rejected with a message pointing at adjusting entries.
- [ ] In a closed quarter, an entry offers Adjust; the adjusting line starts as the opposite kind with the same amounts and
      shows "Adjusting entry". The original is unchanged and links to the adjustment.
- [ ] Reopen needs a reason and a confirmation; the history lists the close and the reopen.
- [ ] Fiscal start month cannot change once a quarter has been closed. Currency cannot change once an entry exists.

### Void
- [ ] Void needs a reason and a confirmation. The line stays on the tape struck through with the word Void, and is left out of every total and the balance.
- [ ] A void entry cannot be edited or voided again.

### Files and settings
- [ ] Export CSV opens the share sheet; a description "=1+1" appears as "'=1+1"; money in and money out columns are never negative.
- [ ] Save backup then Restore backup replaces records after confirmation. A tampered or wrong file is rejected with nothing changed.
- [ ] Restore from an older backup does not lower the entry counter: the next entry number is never one already used.
- [ ] Delete all asks twice; afterwards the app returns to first-run setup and numbers start at 1.
- [ ] Share PDF renders all text, including a description with "<" and "&". Privacy and Support open the Tini Apps pages.

### Accessibility
- [ ] VoiceOver and TalkBack read every control with a label; status chips read their word; amounts read as currency.
- [ ] Targets are at least 44pt on iOS and 48dp on Android. No state is conveyed by colour alone.
