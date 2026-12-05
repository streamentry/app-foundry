# FlareCheck QA

Record only what was actually run. Screenshots go in `qa/`. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/flarecheck`: dates, checklist validation and editing, results, progress, next-unanswered,
  finishing, deficiencies, due dates, reminder plan, CSV, report HTML escaping, backup round-trip and rejection,
  palette contrast.
- `npm run typecheck -w @foundry/flarecheck`, ESLint on `apps/flarecheck`,
  `node scripts/check-pro-vertical-apps.mjs flarecheck`.

## Device checklist (iOS and Android, light and dark)

### First run and empty states
- [ ] Clean install: home explains that records stay on this phone and offers "Add your first site"; the open
      deficiency count reads 0 and "No open deficiencies".
- [ ] Settings, Edit checklists shows "General building walk" with 9 sections and 30 items.
- [ ] Add a site with name only: interval defaults to 12; interval 0, 121, 1.5 and "12 months" are refused with a message.
- [ ] A database error (simulate by corrupting the file in a debug build) shows the error banner with Retry.

### Walk
- [ ] Start inspection: the checklist, inspector (remembered next time) and date (not in the future) are offered.
- [ ] Progress reads "0 of 30 answered" and updates; tapping Pass or N/A scrolls the next unanswered item into view
      (instantly with Reduce Motion on); tapping Deficient does not scroll away.
- [ ] Deficient shows Minor / Major / Critical (Minor preselected, shown in words) and a note field; changing back
      to Pass clears them.
- [ ] Kill the app mid-walk and relaunch: every answer, severity and note is still there; Resume opens at the next
      unanswered item. Android hardware back leaves the walk and shows "Draft saved".
- [ ] Delete draft asks for confirmation; Finish with unanswered items asks and lists them as "Not checked".
- [ ] Carry-forward: a second walk at the same site shows "Open since <date>" on items with an open deficiency.

### Report, deficiencies, schedule
- [ ] Finishing shows the success note and Share PDF opens the share sheet; the PDF shows counts, deficiencies,
      all items and "Findings recorded by the inspector". No claim that a building passes.
- [ ] A site name containing `<b>x</b>` renders as plain text in the PDF.
- [ ] Mark a deficiency corrected: the date cannot precede the found date or be in the future; it moves to "Corrected"
      in the site history; Reopen asks first.
- [ ] A finished inspection cannot be edited. Site due text matches the interval (overdue, due soon, scheduled).

### Reminders
- [ ] Permission is asked only when the Settings switch is turned on. Deny: message shown, app unaffected.
- [ ] Allow: pending notifications exist 14 days before and on the due date; turning the switch off removes them.

### Data
- [ ] Export CSV opens the share sheet; a note starting with `=` opens as text in a spreadsheet; unanswered rows say "Not checked".
- [ ] Backup, Delete all records (two confirmations, the starter checklist returns), Restore round-trips everything.
      A malformed or edited file is rejected with no change.
- [ ] Delete site, delete checklist and delete draft each ask for confirmation; deleting a checklist leaves past inspections intact.

### Accessibility and layout
- [ ] VoiceOver / TalkBack: each result button reads "Pass: <item text>" with its checked state; severity and note
      are labelled; site and deficiency rows read as one button with status in words.
- [ ] Largest Dynamic Type / font scale: item text wraps, result buttons stack vertically, nothing is clipped.
- [ ] Result buttons are at least 56pt tall; other controls 44pt on iOS and 48dp on Android.
- [ ] RTL layout: rows and footers use start/end and mirror correctly.
- [ ] Red appears only on deficiencies and severities; overdue sites use words, not red.
- [ ] iPad and landscape: the content column stays 720pt or narrower.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| (none yet) | | | |
