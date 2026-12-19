# CareLedger QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, with reduce motion on and off, and once in a right-to-left language. Nothing below has
been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/careledger`: date and day arithmetic, strict money parsing and comma-decimal input, mismatch and
  its sentence, every bill transition (valid and invalid), read-only rules, appeal-by days left, checklist edits,
  expense month and per-payer totals, task repeat and month-end clamping, home counts and ordering, CSV escaping, backup
  round-trip and rejection, report escaping, palette contrast.
- `npm run typecheck -w @foundry/careledger`, `npx --no-install eslint apps/careledger`,
  `node scripts/check-pro-vertical-apps.mjs careledger`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states

- [ ] Clean install: Home shows "Who is the paperwork for?" with a first name and a currency. Start with an empty name works.
      A currency of "US" is rejected inline.
- [ ] Empty Home shows the receipt symbol, "No bills yet" and one Add bill button (no second button, no strip hidden).
- [ ] Empty Expenses and Tasks each show a symbol, one line and one add button.
- [ ] Simulate an unreadable database: Home shows "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network or permission prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.

### Bill and statement

- [ ] Add bill: provider required; amount "abc", "-5", "1.234" are rejected under the field; "Bill asks for" blank equals billed.
- [ ] Billed 480.00, asks 210.50, then statement 480.00 / 300.00 / 240.00 / 60.00: the sentence reads "Bill asks $150.50
      more than the statement shows" with a warning symbol. Edit the share to 210.50: it reads "Matches". Share 300.00: it
      reads "Bill asks $89.50 less than the statement shows".
- [ ] The bill never says wrong, error or overcharged anywhere, including the PDF.
- [ ] Comma-decimal device: "125,50" and "1.250,00" are accepted; figures display with a comma; CSV and PDF keep ".".
- [ ] A bill with no recipient is accepted. Details can be edited while open and each edit adds a history line.

### State machine and records

- [ ] RECEIVED shows Add statement only. After the statement the track moves to Matched and Plan to pay and Ask why appear.
- [ ] Plan to pay then Record payment: an amount of 0 is rejected; a valid payment marks the bill Paid, read-only, with a
      payment panel that says it is a record and moves no money.
- [ ] Ask why then Start appeal: six starter steps appear; the checklist can be ticked, renamed, added to and deleted (asks first).
- [ ] Set an appeal-by date 7 days away: the chip reads "Soon: 7 days left" with the soon symbol; 8 days reads "8 days left";
      yesterday reads "Passed: 1 day past". The page says "You set this".
- [ ] Mark sent, Record outcome (Overturned, Partly, Upheld), Close bill. Closed is read-only.
- [ ] Start appeal, Mark sent and Close bill each ask once in a native dialog; Cancel changes nothing. Plan to pay and
      Ask why move at once without a dialog.
- [ ] Void asks for a reason and a confirmation; a void bill shows its reason and takes notes only.
- [ ] Paid, closed and void bills show no edit icons; Add note still works and appears on top of the history.
- [ ] The current dot slides along the track in about 180 ms with a success haptic; with Reduce Motion it jumps; the haptic stays.
- [ ] Double-tapping any action button changes the bill once.

### Home

- [ ] The strip shows counts per station; tapping a station lists its bills. The first station with open bills is selected at launch.
- [ ] Home search finds a bill across all stations by provider, person first name, service/received/due/appeal date, billed/asked/share amount or state word; section reads "Search results: N"; X clears and returns to selected station; no matches shows No matching bills with Clear search; VoiceOver/TalkBack reads search and live result count.
- [ ] Bills sort by nearest user-set date, then oldest received; the one-line "Appeal by" or "Due" on Home opens that bill.
- [ ] At the largest text size the strip becomes a vertical labelled list and nothing truncates.
- [ ] A bill with a statement shows a difference chip on its row: "$150.50 more" (warning), "$89.50 less" (info) or
      "Matches" (tick); none on bills without a statement or on void bills. Rows do not truncate at the largest text size.
- [ ] Dates read in the device's format ("Dec 5, 2026" in US English, "5 Dec 2026" in UK English) on rows, the bill,
      history, checklist, tasks and expenses; the expenses header reads "December 2026". CSV, PDF and backups keep 2026-12-05.
- [ ] In a right-to-left language the track and strip start at the leading edge with Received.

### Expenses and tasks

- [ ] Expense 12.99, 30.00 and 0.01 in one month total 43.00 (hand-check); the previous month is separate; per-payer bars
      list names and amounts; blank payer shows "Not set".
- [ ] Amount 0 is rejected. Editing and deleting an expense (asks first) updates the total.
- [ ] A monthly task due 31 Jan, ticked, creates one due 28 Feb (29 in a leap year); ticking that creates 31 Mar.
- [ ] A weekly task ticked creates one 7 days later. A non-repeating task can be un-ticked; a repeating one cannot.
- [ ] Overdue tasks show the symbol and the word "Overdue".

### Share, backup and delete

- [ ] Share PDF from a bill opens the share sheet; the PDF lists the bill, statement, checklist and history.
- [ ] Export CSV: amounts read as 150.50, text starting with "=" is prefixed with an apostrophe.
- [ ] Save backup, change data, Restore backup: asks first, then replaces everything. A file with a bad bill, a missing
      person or a duplicate id is rejected and names the first bad record; nothing changes.
- [ ] Currency is locked once a bill or expense exists. Removing a person who has bills is refused.
- [ ] Delete all asks twice and returns the app to first run.
- [ ] Privacy and Support links open. Settings shows "Your records only. Not medical, billing or legal advice."

### Accessibility

- [ ] VoiceOver and TalkBack read every control with a role and label; status is spoken as words; icon-only buttons are labelled.
- [ ] Every target is at least 44pt on iOS and 48dp on Android. Text scales with the system. Contrast holds in both themes.
- [ ] Footers stay above the keyboard on every form.
- [ ] With VoiceOver/TalkBack on, Plan to pay speaks "Marked to pay"; saving a statement speaks "Statement saved." and the
      difference sentence; Record payment, outcome and void each speak their result. Nothing is spoken when a save fails.

## Performance (per DESIGN.md budgets)

- [ ] Cold start to first usable action, input feedback, slow frames, peak memory and download size on iPhone SE (3rd gen)
      and Pixel 6a with 3 recipients, 1,200 bills, 2,000 expenses and 400 tasks. Record the numbers.

## Simulator evidence (2026-12-16)

Fresh Release simulator build after `expo prebuild` + `xcodebuild` (`BUILD SUCCEEDED`), installed on iPhone 17 Pro simulator iOS 26.5 with 2 recipients and 4 bills (Received, To pay, Question with appeal-by date, Paid). Captured `home-light.png`, `home-dark.png`, `filtered-search-light.png` and `filtered-search-dark.png` in `/Volumes/SANDISK-Data/app-foundry-builds/careledger/qa/`; filtered state uses query "city" showing City Lab across stations with "Search results: 1" (temporary initial query; source restored and final build rebuilt). No physical device, Android emulator, VoiceOver/TalkBack, large-text or 1,200-bill performance run yet.
