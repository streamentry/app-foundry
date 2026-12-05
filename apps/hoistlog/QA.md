# HoistLog QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (before every build)

- `npm test -w @foundry/hoistlog` (dates, status, route order, visits, findings, CSV, backup, palette contrast)
- `npm run typecheck -w @foundry/hoistlog`, `npx eslint apps/hoistlog`
- `node scripts/check-pro-vertical-apps.mjs hoistlog`

## Device script (iOS and Android, light and dark)

First run and empty states
- [ ] Clean install shows "Add your first building" and no Log visit button.
- [ ] Add a building (name only). The building screen says "Add the first unit."
- [ ] Add a unit. Its page says "Add tasks from templates." and offers templates and a custom task.
- [ ] Settings, Task templates lists the six starters with the "confirm against your jurisdiction" banner.

Populated
- [ ] Add tasks from templates with a last-done date. Cells show a code plus OVERDUE, DUE, OK or NO DATE.
- [ ] Task with no date shows NO DATE and the route line says "with no date", never overdue.
- [ ] Route shows buildings most urgent first; counts match a hand-checked due list.
- [ ] Log visit from the route (building, unit, date, 3 tasks, 1 finding) in under 60 seconds.
- [ ] Completing a task moves its last done to the visit date; an older visit date does not move it back.
- [ ] Call-back visit with only a note saves; an empty visit is refused with a message.
- [ ] Open a finding, change priority, close it with a date and resolution; it stays in history as CLOSED.
- [ ] Red-tagged toggle shows "RED-TAGGED / OUT OF SERVICE (AS RECORDED)" text.
- [ ] 80 buildings, 250 units, 6,000 visits: route scrolls smoothly; logging a visit stays responsive.

Errors and validation
- [ ] Interval field rejects 0, 1.5, -1, 1e2, 121. Future dates are refused. Blank names are refused.
- [ ] Closing a finding with a blank resolution is refused.
- [ ] Edit and delete building, unit, task, template, visit and finding each ask for confirmation first.

Export, backup, restore, delete
- [ ] Each CSV export opens the share sheet; formulas in names and notes (=, +, -, @) are neutralised in a spreadsheet.
- [ ] Backup, delete all (two confirmations, templates return to starters), restore: everything round-trips.
- [ ] A malformed or hand-edited backup (wrong unit link, duplicate id, bad date) is rejected with no change.
- [ ] Offline: airplane mode changes nothing.

Reminder
- [ ] Permission is asked only when the monthly summary is switched on; denying keeps the app working and the switch off.
- [ ] Turning it on schedules notifications for the next 1sts at 09:00 (check pending list); turning off cancels them.

Accessibility and layout
- [ ] VoiceOver and TalkBack: each building row and shaft reads as one button with counts and statuses in words.
- [ ] Largest text size: the shaft stack becomes a list; nothing clipped; targets stay at least 44pt or 48dp.
- [ ] Dark mode, RTL (shaft order reverses), iPad and landscape (content column up to 720pt).
- [ ] Machine-room lighting: contrast acceptable at low brightness.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-05 | none | none | Not device-tested. Unit tests, type check, lint and bundle only. |
