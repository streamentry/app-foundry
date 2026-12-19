# IEPBinder QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, in a right-to-left language, and with reduce motion on and off. Nothing below has been
run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/iepbinder`: date and time keys, strict money parsing and comma-decimal input, action machine
  (OPEN to DONE or DROPPED, overdue), incident machine, claim machine (every valid and invalid transition, outcome from
  the running total, over-reimbursement, charge lock), cover-sheet figures, form parsing, validation of every record,
  CSV formula-injection escaping, backup round trip and rejection (format, version, size, foreign keys, duplicates,
  caps), report escaping, palette contrast.
- `npm run typecheck -w @foundry/iepbinder`, `npx --no-install eslint apps/iepbinder`,
  `node scripts/check-pro-vertical-apps.mjs iepbinder`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states
- [ ] Clean install: "Start your binder" asks for a first name or initials and a currency only. An empty name is rejected.
- [ ] After setup the Overview shows 0, $0.00 and 0, the Add button and "No open actions" with its symbol.
- [ ] Each empty tab (Meetings, Incidents, Claims) shows its symbol, one line and its Add button, and no second Add.
- [ ] Simulate an unreadable database: "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network prompt appears.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Binder tabs and page turns
- [ ] Four tabs on the leading edge show a symbol and a word (Overview, Meetings, Incidents, Claims). The open tab is
      outlined; tapping another slides the page in over about 200 ms with a selection haptic.
- [ ] With Reduce Motion on, the page swaps instantly and the strike-through on a finished action is instant.
- [ ] On a phone narrower than 360pt, and at the largest text size, the tabs become a segmented control across the top.
- [ ] In a right-to-left language the tabs sit on the right (leading) edge and the page slides in from that side.
- [ ] The three punched holes are decorative: VoiceOver and TalkBack skip them.

### Meetings and action items
- [ ] Add meeting: date defaults to today; choosing roles adds optional name fields; an unnamed role is allowed. After
      saving, the meeting page opens.
- [ ] Capture three action items in under 90 seconds using Save and add: owner defaults to Me, due defaults to 7 days.
- [ ] An item due yesterday shows OVERDUE with a symbol; due within 3 days shows DUE SOON; later shows OPEN.
- [ ] Checking an item strikes it through over 120 ms, buzzes once and saves; a rapid second tap does nothing.
- [ ] Dropping asks for a reason, then an Alert; the item stays with its reason and cannot be reopened.
- [ ] The Overview "Actions due" block opens the Actions screen with overdue items first.
- [ ] Share PDF produces a one-page summary; notes with angle brackets print as text.
- [ ] Delete meeting names the number of action items in its Alert.

### Incidents
- [ ] Add incident: time defaults to now; the date cannot be in the future; follow-up note appears only with the switch.
- [ ] Logging with follow-up on starts in FOLLOW-UP. A logged incident offers Follow up and Close; a follow-up incident offers Close.
- [ ] Closing asks for confirmation and records today; a closed incident has no status buttons.
- [ ] Editing a follow-up incident and switching follow-up off asks you to close it instead.

### Claims
- [ ] Add claim: charged "120.00" saves as $120.00; "-5", "1.234", "abc" and 0 are rejected with a message.
- [ ] Comma-decimal device: "125,50" is accepted; amounts display with a comma; CSV and PDF keep ".".
- [ ] Mark submitted (date cannot be in the future or before the service date), then Record outcome with 0: DENIED, and the
      preview line says so before saving. Resubmit, then 80.00: PART PAID with $40.00 outstanding on a $120.00 claim.
- [ ] A total below what is already recorded is rejected. 130.00 on a $120.00 claim: REIMBURSED, outstanding $0.00 and a note
      about the extra $10.00.
- [ ] The charge field is locked once a reimbursement is recorded. Close claim needs a reason and an Alert; the claim leaves
      the open total.
- [ ] Claims open on the Overview equals the hand total of outstanding on claims that are not reimbursed or closed.
- [ ] Claims PDF for a range includes only that child's claims by service date, with exact totals.
- [ ] Changing currency in Settings is blocked once a claim exists.

- [ ] A claim whose follow-up date is today or earlier shows the bell "Follow up" chip; the Overview Claims block says
      "1 to follow up". A future follow-up date or a reimbursed claim shows neither.

### Children, data and settings
- [ ] Add a second child: the switcher appears on every page and each child's data stays separate. Renaming works.
- [ ] Deleting a child names the counts in the Alert and removes only that child's records; the last child cannot be deleted.
- [ ] Export CSV opens the share sheet; a note starting "=" arrives as text with an apostrophe.
- [ ] Save backup, change data, Restore backup: the Alert shows counts and nothing changes until confirmed. A non-backup
      file, a file with a broken child reference and an oversized file are rejected with a plain message.
- [ ] Delete all asks twice and leaves the first-run screen.
- [ ] Privacy and Support open the site pages. The scope line reads "Your notes. Not legal, educational or insurance advice."

### Accessibility
- [ ] Add action: tap "2 weeks", the Due field shows the date 14 days out and the chip is selected; pick another date with the
      picker and no chip is selected. Rows read "Due in 14 days (Dec 31)", and a late one "3 days late (Dec 14)".
- [ ] With VoiceOver and TalkBack: checking an item says "Done: …"; Mark submitted says "Claim marked submitted"; a part
      paid outcome says "Claim part paid. $40.00 still owed". A failed save says nothing extra.
- [ ] Every control has a role and a label; all targets are at least 44pt (iOS) and 48dp (Android).
- [ ] Status is always a word plus a symbol. Text scales with the system setting without clipping.
- [ ] Both themes are legible; light and dark screenshots of each tab are captured for the design review.
