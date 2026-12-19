# BidWalk QA

Record only what was actually run. Screenshots go in `qa/`. All steps on iOS and Android, light and dark, normal and
largest text, with Reduce Motion on and off.

## Automated (run before every build)

- `npm test -w @foundry/bidwalk`: money parsing and rounding, every figure and formula, allowance states, home bid
  search/status/over-allowance filters, the full status machine including rejected transitions, never-reused numbers,
  room reordering, CSV escaping, backup round-trip and rejection, PDF escaping, palette contrast.
- `npm run typecheck -w @foundry/bidwalk`, `npx eslint apps/bidwalk`, `node scripts/check-pro-vertical-apps.mjs bidwalk`.

## Hand-computed sample (USD, markup 10, contingency 5, tax on at 8.25)

Kitchen: Demo 2.5 hr x 120.00 = 300.00; Cabinets 1 x 4,000.00 (allowance 4,000.00); Tape 1.5 m x 3.33 = 4.995 -> 5.00.
Kitchen 4,305.00. Bath: Tile 3 x 1,234.56 = 3,703.68; Caulk 0.33 x 0.50 = 0.165 -> 0.17. Bath 3,703.85.
Subtotal 8,008.85; markup 800.89; contingency 440.49; tax 763.14; **total 10,013.37**.

## Device script

### First run, empty and recovery states

- [ ] Clean install: home shows a "Business name" card, then "No bids yet" with a house symbol and one New bid button.
- [ ] Home search/filter: search BW-002, client, title, address and a room name; filter each status and Over allowance; live "Showing X of Y bids" count updates; Clear resets; no matches shows "No matching bids" with Clear filters; active key state and deleted-draft row hiding while filtering work.
- [ ] Home search/filter with VoiceOver/TalkBack: key, field, chips, selected state, live count and Clear are announced; targets are at least 44pt/48dp.
- [ ] Save a business name: the card goes away. Adding a bid without a name also dismisses it.
- [ ] Open a bid with no rooms: a door symbol, "No rooms yet", and one Add room button.
- [ ] Open a room with no lines: "No lines yet" and Add line.
- [ ] Corrupt or lock the database file (simulator): home shows the error, Try again, Save copy, and Reset. Reset asks for
      confirmation and the app starts empty.

### Bids, rooms and lines

- [ ] New bid: title required; currency must be three letters; markup and contingency start empty (or at your Settings
      defaults); tax is off until switched on. Rates such as "-1", "abc", "100.5" are rejected with a message.
- [ ] Add Kitchen from the starter chips, then rename it. Add Bath. Reorder with the move buttons: the card slides in
      about 140 ms (instantly with Reduce Motion); first and last rooms disable the outer button.
- [ ] Enter the sample lines. The live line total and its formula appear while typing; quantity 0, cost "-1", "1.234" and
      blank cost are rejected.
- [ ] Bid totals match the sample to the cent. Tap each figure: its formula opens and closes.
- [ ] Comma-decimal device (for example German): "1.250,50" and "2,5" are accepted and shown with commas; the CSV and
      PDF keep ".".
- [ ] Currency cannot be changed once the bid has a line.

### Allowances and selections

- [ ] Mark Cabinets as an allowance (blank amount uses the line total). The room card and bid header show a gauge in words.
- [ ] Record a choice of 4,240.00: the gauge fills over about 200 ms (instantly with Reduce Motion) and reads "Over by"
      240.00 on the line, room and bid. The bid total is unchanged and "Selections over allowance" shows beside it.
- [ ] Record 3,500.00: reads as within the allowance with a 500.00 credit. The total is unchanged.
- [ ] Clear the choice (confirmation) and switch the allowance off: the choice is dropped.

### Status machine

- [ ] Draft offers: Add room, Present bid, Void bid, Delete draft, Share. Presenting asks first and needs one priced line.
- [ ] Presented offers: Record acceptance, Mark declined, Void bid; rooms and lines can still be edited.
- [ ] Record acceptance: name required, date picker, method, optional note; the label "Acceptance record — not an
      electronic signature" is shown. After saving: ACCEPTED with a symbol, rooms, lines and rates are read-only, client
      choices can still be recorded, and the banner says changes after acceptance are tracked as change orders elsewhere.
- [ ] Declined: read-only; only Void bid is offered. Void needs a reason and shows VOID with the reason; void is terminal.
- [ ] Delete draft asks first. The home list then shows "BW-00N deleted draft"; a new bid gets the next number, never
      the deleted one.

### PDF, export, backup, restore, delete

- [ ] Share PDF > Bid: business name and contact appear if set; rooms, lines, allowances, totals and the acceptance record.
- [ ] Share PDF > Selections: overage in words; "not included in the bid total".
- [ ] Titles or notes containing `<b>`, `&` and quotes appear literally in both PDFs.
- [ ] Export CSV opens the share sheet; a line named `=1+1` opens as text in a spreadsheet; no cell starts with a minus.
- [ ] Backup, delete all, restore: bids, rooms, order, lines, selections, records, deleted-draft numbers and the next
      number all return. A malformed or edited file is rejected with no change.
- [ ] Restore asks for confirmation naming counts. Delete all asks twice. Delete room, delete line and clear choice ask once.

### Accessibility and layout

- [ ] VoiceOver and TalkBack: every control has a role and name; gauges and the ring read their value in words; status
      is spoken as words.
- [ ] Largest text: gauge labels wrap below the bar; no clipped totals; footers stay above the keyboard.
- [ ] RTL: room spine and gauge fill start at the leading edge.
- [ ] Targets are at least 44pt (iOS) and 48dp (Android).

| 2026-12-16 | Release simulator build (`xcodebuild`, JS entry-4198a2f8…) | iPhone 17 Pro simulator, iOS 26.5 | Build succeeded; seeded 4 bids (draft, presented with over-allowance selection, accepted within allowance, declined) plus deleted draft BW-005. Captured home light/dark and filtered-search light/dark with query "oak" + Over allowance showing "Showing 1 of 4 bids" to `/Volumes/SANDISK-Data/app-foundry-builds/bidwalk/qa/`. Filtered state used a temporary initial-state change for headless capture; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 100-bid performance run yet. |
