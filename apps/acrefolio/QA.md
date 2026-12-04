# Acrefolio QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/acrefolio` — domain (dates, due status, money, CSV, backup) and palette contrast.
- `npm test -w @foundry/pro-access` — entitlement rules (store vs cache, expiry, free limit).
- `npm run typecheck -w @foundry/acrefolio`, `npx eslint apps/acrefolio packages/pro-access`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install → empty state → add first system → log a service → card shows due status.
- [ ] Second system on free plan opens the Pro screen; existing system stays editable.
- [ ] Pro screen without store products shows the "store can't be reached" notice, never a broken button.
- [ ] Sandbox purchase (monthly and annual), restore on reinstall, cancel → lapse returns to free without data loss.
- [ ] Offline after purchase: Pro stays active until cached expiry, then falls back to free.
- [ ] Reminders: permission asked only on toggle; notifications scheduled 7 days before and on the due date.
- [ ] CSV export opens share sheet; formulas in contractor/notes are neutralised in a spreadsheet.
- [ ] Backup → delete all → restore round-trips; a malformed file is rejected with no change.
- [ ] Delete system / service / all records each ask for confirmation.
- [ ] VoiceOver / TalkBack read cards as one button with status in words; largest Dynamic Type has no clipping.
- [ ] iPad and landscape: content column stays ≤720pt wide.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-04 | Debug, `expo run:ios` | iPad Pro 13 simulator (Xcode 27.2) | Clean install empty state; add septic system (36-month interval); log pump-out with cost 1,250.5 → shows 1,250.50 and next due 2029-12-04 ON TRACK; records persist across relaunch; second system opens Pro screen; with no IAP products configured the Pro screen shows the "not available" notice; dark mode renders. Not tested: purchases, reminders, export/backup, Android, VoiceOver, iPhone. Screenshots in `qa/`. |
