# PaintBid QA

Record only what was actually run. Screenshots go in `qa/`. All steps on iOS and Android, light and dark.

## Automated (before every build)

- `npm test -w @foundry/paintbid`: room geometry, every priced line against hand totals, paint containers, totals,
  discount cap, labor mode, formulas, the full status machine including rejected transitions, never-reused numbers,
  form parsing (comma decimals), backup round trip and rejection, CSV escaping, PDF escaping, palette contrast.
- `npm run typecheck -w @foundry/paintbid`, eslint on `apps/paintbid`,
  `node scripts/check-pro-vertical-apps.mjs paintbid`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run and empty states

- [ ] Clean install: home shows the setup card (business name, Feet or Metres, Start). After Start: roller symbol, "No quotes yet", New quote.
- [ ] New quote with no customer name: refused with a message. With a name: opens the quote, "No rooms yet" with Add room.
- [ ] A quote with no rooms cannot be sent ("Add at least one room").

### Search, filter and numbering edge cases

- [ ] With five quotes across statuses, open Search and filter from the header. Search by customer, address, quote number and a room name; results narrow as typed and case is ignored.
- [ ] Filter Draft, then Sent, then Accepted, Declined, Void and All; the selected chip shows a check icon and accessible selected state, and the live count reads "Showing X of Y quotes".
- [ ] Search with no matches: EmptyState "No matching quotes" with Clear filters; New quote is hidden until cleared.
- [ ] Clear search with the X in the field and Clear in the panel; both reset query and status.
- [ ] Delete every draft so only deleted-draft rows remain: New quote is still visible in the footer, and the next quote skips every already-issued or deleted number.
- [ ] VoiceOver/TalkBack: search field, filter button active/selected state, status radios and the result count are announced; all targets are at least 44pt/48dp.

### Rooms and maths

- [ ] Add a 12 x 10 x 8 ft room: live area reads 472 ft2 (walls 352 plus ceiling 120). Add a door (1 x 21) and two windows (2 x 15): 421 ft2.
- [ ] With Rates and paint set (walls 0.55, ceiling 0.60, trim 1.25, door 45, window 30; 2 coats on walls and trim, 1 on the rest; trim and doors and windows on, 2 doors, 2 windows): room price 663.10.
- [ ] Switch a surface off: the area figure, price and share bar update; the count-up runs (instant with Reduce Motion).
- [ ] An opening larger than the wall: wall area shows 0, never negative.
- [ ] Length "0", "-3", "1.234", "abc": rejected with the field name. A comma decimal ("12,5") works on a comma-locale device and display follows the device separator.
- [ ] Trim: "Use room perimeter" on and off with a typed length. The coats stepper stops at 1 and 4.
- [ ] Tap a room's figure: formulas appear with the typed numbers. Open Breakdown: every total has a formula.
- [ ] Labor mode: Price by labor hours, hourly 55, room labor 1:30 gives 82.50.
- [ ] Paint: coverage 350, container 38.50, markup 10: three containers and a 127.05 materials line. Clear the coverage: the line disappears.
- [ ] A discount larger than the subtotal: the total never goes below zero and Send quote refuses.
- [ ] Room checks: add openings totalling the gross wall area (12 x 10 x 8 ft, one opening of 352): a warning symbol and "Openings cover all the wall area. Walls price at zero." appear under the live area while typing, before a name is entered. Switch every surface off in area mode: "No surfaces are on. This room prices at zero." Neither blocks Save room; neither shows in labor mode for the surfaces check.
- [ ] Copy room: open a saved Bedroom in a draft and tap Copy room. The quote shows "Bedroom 2" right after it with the same area and price; copy again from Bedroom: "Bedroom 3". With unsaved edits, Copy room first asks "Copy saved room?". At 40 rooms it shows the room limit and copies nothing.
- [ ] Unsaved changes: type a length, then swipe the room sheet down or tap back: "Discard changes?" with Cancel and Discard. Cancel keeps the typed values; Discard closes. Opening a room and leaving without changes closes with no question. Save room and Delete room close with no question.
- [ ] VoiceOver: after Save room or Copy room, VoiceOver says "<room> saved. <area> paintable. Quote total <total>."

### Status machine

- [ ] Draft offers Send quote, Share PDF, Text summary, Duplicate, Void quote, Delete draft, and Add room as the bar action.
- [ ] Sent: Record accepted (bar), Record declined, Void quote, Duplicate. Rooms and rates cannot be edited.
- [ ] Record accepted: name required, date picker, method, note, banner "Acceptance record — not an electronic signature". After saving: success haptic, ACCEPTED chip, read-only, record card shown.
- [ ] Accepted offers Share PDF (bar), Text summary and Duplicate. Duplicate gives a new draft with the next number and the same rooms.
- [ ] Declined can be voided. Void needs a reason; void is terminal.

### Numbering

- [ ] The first quote is PB-0001. Delete a draft (confirm): the list shows "PB-000N deleted draft" and the next quote skips it.
- [ ] Change the prefix in Settings: new quotes use it, old ones keep theirs.

### Share, export, backup, restore, delete

- [ ] Share PDF: rooms, areas, lines, totals, terms and status. Names with `<b>`, `&` and quotes appear literally.
- [ ] Text summary opens Messages with the summary, addressed to the saved phone number.
- [ ] Export CSV: a customer named `=1+1` opens as text; no cell starts with a minus.
- [ ] Backup, delete all (asks twice), restore: quotes, statuses, acceptance records, deleted-draft numbers and the counter return. A malformed or edited file is rejected with no change.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.
- [ ] Unreadable database (simulate in a debug build): Try again, Save backup and Reset data (two confirmations) are offered.

### Accessibility and layout

- [ ] VoiceOver and TalkBack: quote cards read number, customer, total, status and rooms; steppers adjust with swipe up and down; status is always a word with a symbol.
- [ ] Largest text size: the 34pt total and 28pt area figures wrap instead of truncating; forms scroll; footers stay above the keyboard.
- [ ] Dark mode, RTL and iPad landscape (content column at most 720pt). Targets are at least 44pt on iOS and 48dp on Android.

## Results

| Date       | Build                                    | Device | Result                          |
| ---------- | ---------------------------------------- | ------ | ------------------------------- |
| 2026-12-06 | Domain tests, typecheck, lint, JS bundle | none   | No device or simulator run yet. |
