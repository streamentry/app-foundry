# RigAtlas QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/rigatlas` — domain (dates/DST, whichever-first intervals, meter order, money, CSV, backup,
  checklists, unit lock) and palette contrast.
- `npm test -w @foundry/pro-access` — entitlement rules.
- `npm run typecheck -w @foundry/rigatlas`, `npx eslint apps/rigatlas`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install → empty state → add rig → add component with months + miles + hours → log a service with readings.
- [ ] Update odometer and generator hours from the meter cards; a lower value asks for confirmation; cancelling saves nothing.
- [ ] Index row shows the interval that comes first; status is written in words.
- [ ] Distance unit chip locks after an odometer reading exists.
- [ ] Second rig on free plan opens the Pro screen; the existing rig stays editable.
- [ ] Pro screen with no products shows a notice, never a broken button.
- [ ] Sandbox purchase (monthly and annual), restore on reinstall, cancel → lapse returns to free without data loss.
- [ ] Reminders: permission asked only on toggle; date intervals notify 7 days before and on the day.
- [ ] CSV export opens the share sheet; formulas in shop/notes are neutralised in a spreadsheet.
- [ ] Backup → delete all → restore round-trips; a malformed or foreign file is rejected with no change.
- [ ] Checklists: starter items only on request, editable, removable, "Clear ticks" confirms.
- [ ] Delete rig / component / service / reading / all records each ask for confirmation.
- [ ] VoiceOver / TalkBack read index rows and meter cards as single buttons; largest Dynamic Type has no clipping.
- [ ] iPad and landscape: content column stays ≤720pt wide.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-04 | Debug, `expo run:ios` | iPad Pro 13 simulator (Xcode 27.2), dark mode | Clean install empty state; add rig "Big Blue" (Class C, miles); add generator component (12 months / 150 generator hours) — before any service it shows UNSCHEDULED; log DIY service at 412 h, cost 89.5 → hour meter drum shows 000412, next due 2027-12-04 NOT DUE; records persist across relaunch; "+ Rig (Pro)" on the free plan opens the Pro screen; with no IAP products configured the Pro screen shows the "not available" notice. Route tag (redrawn, generic) renders. Observed: occasionally the first tap after closing a sheet did not register (second tap did) — recheck on a physical device. Not tested: light mode, purchases, reminders, checklists, export/backup, Android, VoiceOver, iPhone. Screenshots in `qa/`. |
