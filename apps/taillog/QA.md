# TailLog QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/taillog`: dates (end-of-month, leap years, DST), tenths parsing, due status and binding,
  ranking, tach and logging transitions, CSV escaping, backup round-trip and rejection, reminders, palette contrast.
- `npm run typecheck -w @foundry/taillog`, `eslint apps/taillog`.
- `node scripts/check-pro-vertical-apps.mjs taillog`.

## Device checklist (iOS and Android, light and dark)

### First run and empty states
- [ ] Clean install shows "Add your aircraft" with a single clear action; no pre-filled data.
- [ ] Add aircraft: tail number and current tach required; invalid tach (12.55, -1, 1e3) is refused with a message.
- [ ] Duplicate tail number is refused. Starter items are all ticked by default; unticking removes them.
- [ ] After adding, the home screen shows the tach figure and starter items. Items with no interval read "Set an
      interval to see when it's due"; items with an interval but no last done say what to add.
- [ ] Time to add an aircraft with 5 starter items and their last-done values: under 4 minutes.

### Due maths on screen
- [ ] Annual inspection last done 2026-01-31, 1 month, end of month: next date 2026-02-28.
- [ ] 12 months from 2026-03-15 with end of month: 2027-03-31. Without it: 2027-03-15.
- [ ] Oil change 50 hr last done at 1200.0 with tach 1243.0: 7.0 hr left, DUE SOON; tach 1250.1: 0.1 hr over, OVERDUE.
- [ ] An item with both limits shows both lines and marks which comes first; the item screen shows the working.
- [ ] The word (OVERDUE / DUE SOON / OK / NOT SET) is always present, not just colour.
- [ ] Changing the aircraft's hours or days threshold moves items between DUE SOON and OK.

### Tach
- [ ] Update tach with a higher value saves and updates the home figure; the history lists it as "Reading".
- [ ] A lower value shows the confirmation alert; Cancel changes nothing; confirming records "Corrected reading".
- [ ] Future dates are refused.

### Logging maintenance
- [ ] Log maintenance with ticked items resets their last done and the due lines update.
- [ ] An entry tach above the current tach raises the current tach; below it leaves it unchanged (info banner).
- [ ] An entry dated before an item's last done does not move that item.
- [ ] Entry detail shows all fields; Delete asks for confirmation and items keep their last-done values.
- [ ] Logbook with a long list (restore a large backup, 2,000 entries) scrolls smoothly.

### Errors, export, backup, restore, delete
- [ ] CSV exports open the share sheet; a description starting with `=` is neutralised in a spreadsheet.
- [ ] Backup, delete all, restore round-trips every aircraft, item, entry and reading.
- [ ] A malformed or edited backup (missing item, wrong aircraft, bad date) is rejected with no change.
- [ ] Delete item, delete entry, delete aircraft each ask for confirmation; delete all asks twice.
- [ ] Database failure path: if records cannot be opened, the banner reads "Records could not be opened".

### Reminders
- [ ] Permission is asked only when the toggle is switched on. Denying shows the message and the app keeps working.
- [ ] A calendar-based item produces a pending notification on the day it enters DUE SOON; editing the item
      reschedules it; turning reminders off clears them. Hours-only items produce none.

### Accessibility
- [ ] VoiceOver / TalkBack: each due row reads as one button with status, remaining, due point and starter caption;
      logbook rows read in full; the tach figure reads with its date.
- [ ] Largest Dynamic Type / font scale: the tach figure scales and shrinks to fit; due rows reflow to two lines; no
      clipped controls.
- [ ] Targets are at least 44pt (iOS) / 48dp (Android). Arabic or Hebrew RTL layout mirrors correctly.
- [ ] Dark mode: status words and bars are legible on all three surfaces.
- [ ] iPad and landscape: the content column stays at most 720pt wide.

### Performance (signed release builds, see DESIGN.md budgets)
- [ ] Cold start to the next-due list, input feedback, slow frames, peak memory and download size recorded on an
      iPhone SE (3rd gen) and a Pixel 6a with 3 aircraft, 40 items and 2,000 entries.
