# HullLedger QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/hullledger` — dates/DST, month + hour "whichever first" due math, meter order and
  resets, expiry status, money and hours parsing, CSV formula guard, whole-collection backup validation,
  launch-prep list operations, palette contrast (both themes).
- `npm test -w @foundry/pro-access` — entitlement rules.
- `npm run typecheck -w @foundry/hullledger`, `npx eslint apps/hullledger`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install → empty state → add vessel → lands on the vessel ledger.
- [ ] Log hours; log a lower number → "Meter lower than before" asks; "Fix the number" saves nothing; "Meter was reset" saves and marks the reading.
- [ ] A reading dated before a higher later reading is refused with the later date shown.
- [ ] Service item with 12 months / 100 h → log service with hours → row shows both limits; logging hours near the limit flips it to DUE SOON / OVERDUE by hours.
- [ ] Service entry or reading dated in the future is refused.
- [ ] Equipment date in the past shows EXPIRED in words; no "safe / compliant / approved" text anywhere.
- [ ] Launch prep: starter lines are labelled as generic; tick, reorder (buttons and VoiceOver actions), delete (confirmed), new season (confirmed).
- [ ] Second vessel on free plan opens Pro; existing vessel stays fully editable.
- [ ] Pro screen with no products shows a notice (store unreachable vs not available), never a broken button.
- [ ] Sandbox purchase (monthly and annual), restore on reinstall, cancel → lapse returns to free without data loss.
- [ ] Reminders: permission asked only on toggle; notifications 7 days before / on service dates and 30 days before / on expiry dates.
- [ ] CSV export opens share sheet; formulas in notes are neutralised in a spreadsheet.
- [ ] Backup → delete all → restore round-trips; a malformed or tampered file is rejected with no change.
- [ ] Delete vessel / item / entry / reading / equipment / all records each ask for confirmation and say what goes.
- [ ] VoiceOver / TalkBack: ledger rows read as one button with status in words; tabs announce selection; checklist rows are checkboxes.
- [ ] Largest Dynamic Type / font scale: no clipped figures; iPad and landscape keep the column ≤ 720 pt.
- [ ] iOS back button from the vessel screen reads "Vessels", not "index".

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-04 | Debug, `expo run:ios` | iPad Pro 13 simulator (Xcode 27.2), dark mode | Clean install empty state; add vessel "Sea Otter" (powerboat); add engine-oil item (12 months / 100 engine hours) — shows NOT COUNTING until first service; log DIY service at 1,234.5 h, cost 185 → next due 2027-12-04 or 1,334.5 h, AHEAD; vessel card shows 1,234.5 h and NOTHING DUE SOON; "Add a vessel" on the free plan opens the Pro screen; with no IAP products configured the Pro screen shows the "not available" notice. Observed: occasionally the first tap after closing a sheet or going back did not register (second tap did) — recheck on a physical device. Not tested: light mode, expiry dates, launch prep, purchases, reminders, export/backup, Android, VoiceOver, iPhone. Screenshots in `qa/`. |
