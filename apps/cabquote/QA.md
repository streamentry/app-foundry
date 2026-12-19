# CabQuote QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, and with reduce motion on and off. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/cabquote`: money parsing and comma-decimal input, per-line half-up rounding, totals with
  discount and tax, every status transition (valid and invalid), void rules, invoice snapshot, never-reused numbers,
  deposits and payments against the balance, home figures, home job search/status filtering, timer conversion, form
  parsing, CSV escaping, backup round-trip and rejection, report escaping, palette contrast.
- `npm run typecheck -w @foundry/cabquote`, `npm exec eslint apps/cabquote`,
  `node scripts/check-pro-vertical-apps.mjs cabquote`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states

- [ ] Clean install: Home shows "Set up your business" with name and prefix. An empty name is rejected. An invalid prefix
      ("TOO-LONG1", "") is rejected with a message.
- [ ] After setup, empty Home shows the receipt symbol, "No jobs yet" and one New quote button (no second button).
- [ ] Home search/filter: open the search key, search Q-0002, customer, title, address, phone digits and email; select each status chip including Part paid and Void; live "Showing X of Y jobs" count updates; Clear resets; no matches shows "No matching jobs" with Clear filters; the active key shows selected state.
- [ ] Home search/filter with VoiceOver/TalkBack: key, field, radio chips, selected state, live count and Clear are announced; targets are at least 44pt/48dp.
- [ ] Empty price book shows "Price book is empty", Add item and Starter names. Starter names adds five items with "No price".
- [ ] Simulate an unreadable database: Home shows "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.

### Quote building

- [ ] New quote: typing a name offers existing matches and "New customer"; creating shows Q-0001 in the header.
- [ ] A priced chip adds a line in one tap. A chip with "set price" opens the line form with the name filled in.
- [ ] Line 2.5 hr at 120.00 and 1.5 m at 3.33: lines read 300.00 and 5.00, subtotal 305.00. With tax 8.25 the tax reads
      25.16 and the pinned total 330.16. With discount 5.00 and tax 8.25 the total reads 324.75.
- [ ] The pinned total counts to its new value in about 160 ms; with Reduce Motion it swaps instantly.
- [ ] Stepper plus and minus change quantity by 0.25 for hr and 1 for other units, never below 0.01.
- [ ] Price "-1", "1.234", "abc" and quantity "0" are rejected with a message. Price 0 is accepted.
- [ ] Comma-decimal device (for example German): "2,5" and "120,00" are accepted; figures display with a comma; CSV and PDF keep "."
- [ ] A discount above the subtotal is rejected. Tax switch on with an empty rate is rejected.
- [ ] At the largest text size the total bar grows, nothing truncates, and the footer stays above the keyboard on every form.

### Status machine

- [ ] Draft: Send quote is disabled with no lines. Send asks Share PDF or Text customer (Text only when a phone is saved).
      After sending the quote is read-only and shows Record acceptance.
- [ ] Sent: Record acceptance saves name, date, method and note; the panel reads "Acceptance record — not an electronic signature".
      A future date and a date before the sent date are rejected.
- [ ] Sent: Mark declined asks first. Declined offers Copy quote as the main action and Void.
- [ ] Void needs a reason and a confirmation. A void quote still shows its number and reason.
- [ ] Delete draft asks first. The next quote skips the deleted number; Settings, Numbers lists the skipped number.
- [ ] Copy quote makes a new draft with a new number and the same lines. The original is unchanged.

### Deposit, invoice and payments

- [ ] Accepted: Record deposit above the total is rejected; a valid deposit appears under Deposits and in Home, Deposits held.
- [ ] Make invoice shows a two-tap confirm with the next number (INV-0001) and total. Created, the invoice opens.
- [ ] The invoice balance equals total minus deposits. Record payment reduces it; overpaying is rejected.
- [ ] Status moves Open, Part paid, Paid with symbol and word. Home To collect falls as payments are recorded.
- [ ] Changing the business name or prefix in Settings does not change an issued invoice or its number.
- [ ] Void invoice needs a reason and is refused while payments are recorded; after removing them it voids and keeps its number.
- [ ] Removing a deposit or payment asks first.

### Visit timer

- [ ] Start visit on a draft; force-quit and reopen: the clock continues from the stored start. Home shows the timer banner.
- [ ] Starting a second timer on another draft is refused with a message.
- [ ] Stop visit asks for minutes and rate; 47 min shows "47 min = 0.78 hr"; adding writes a labor line. "0", "1.5", "1441" are rejected.
- [ ] Discard asks first and adds no line.

### Files and settings

- [ ] Export CSV opens the share sheet; a customer named "=1+1" appears as "'=1+1".
- [ ] Save backup then Restore backup replaces records after confirmation. A tampered or wrong file is rejected with nothing changed.
- [ ] Delete all asks twice; afterwards Home shows first-run setup and numbers start at 1.
- [ ] Currency cannot be changed once a quote exists. Privacy and Support open the Tini Apps pages.
- [ ] PDFs for a quote and an invoice render all text (including a customer name with "<" and "&").

### Accessibility

- [ ] VoiceOver and TalkBack read every control with a label; status chips read their word; amounts read as currency.
- [ ] Targets are at least 44pt on iOS and 48dp on Android. RTL layout mirrors correctly.
- [ ] No state is conveyed by colour alone.

| 2026-12-16 | Release simulator build (`xcodebuild`, JS entry-da2accab…) | iPhone 17 Pro simulator, iOS 26.5 | Build succeeded; seeded 4 jobs (Part paid invoice $305 with $100 paid, draft, sent, declined). Captured home light/dark and filtered-search light/dark with query "oak" + Part paid showing "Showing 1 of 4 jobs" to `/Volumes/SANDISK-Data/app-foundry-builds/cabquote/qa/`. Filtered state used a temporary initial-state change for headless capture; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 1,500-job performance run yet. |
