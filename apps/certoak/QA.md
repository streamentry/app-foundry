# CertOak QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/certoak` — domain (dates, quarter-credit parsing, pace, status, cycle years,
  cycle rollover, money, CSV, backup validation) and palette contrast.
- `npm test -w @foundry/pro-access` — entitlement rules.
- `npm run typecheck -w @foundry/certoak`, `npx eslint apps/certoak`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install → empty state → add first certification → log credits → dial and readouts update.
- [ ] Credits field rejects 1.2, -1, 1e2; accepts 0.25, 1.5, 12.75; future dates are refused.
- [ ] Entry dated outside the cycle shows the warning, appears struck through and is not counted.
- [ ] Second certification on free plan opens the Pro screen; the existing one stays editable.
- [ ] Pro screen without store products shows a notice, never a broken button.
- [ ] Sandbox purchase (monthly and annual), restore on reinstall, cancel → lapse returns to free without data loss.
- [ ] Start next cycle: confirmation states what is archived; old cycle selectable and its entries intact.
- [ ] Reminders: permission asked only on toggle; cycle-end, fee and pace notifications scheduled (check pending list).
- [ ] CSV export opens share sheet; formulas in provider/evidence/notes are neutralised in a spreadsheet.
- [ ] Backup → delete all → restore round-trips including archived cycles; a malformed file is rejected with no change.
- [ ] Delete entry / certification / all records each ask for confirmation.
- [ ] VoiceOver / TalkBack: panels read as one button with status in words; the dial reads its sentence; ledger rows read fully.
- [ ] Largest Dynamic Type / font scale: no clipped readouts; dial centre text shrinks to fit.
- [ ] Avenir Next / Avenir Next Condensed render on iOS; condensed fallback on Android.
- [ ] Dial ticks render in the right positions (transform order rotate → translate) on both platforms.
- [ ] iPad and landscape: content column stays ≤720pt wide.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-04 | Debug, `expo run:ios` | iPad Pro 13 simulator (Xcode 27.2), dark mode | Clean install empty state; add certification (issuer "Example Security", cycle 2026-12-04 → 2029-12-03, 120 credits) → card shows 0.00 / 120.00, 1095 days left, ON PACE, needs 3.50 credits/month (pace rounds up to the next 0.25); log 7.5 credits "Cloud workshop" with evidence `=CERT-0042` → gauge 6%, remaining 112.50, pace 3.25, ledger row TRN · Logged · Evidence noted; "Add a certification" on the free plan opens the Pro screen; with no IAP products configured the Pro screen shows the "not available" notice. Found and fixed: ledger count read "1 entries". Simulator typing occasionally dropped trailing words (test harness, not app). Not tested: light mode, purchases, reminders, CSV export (formula guard), backup/restore, next cycle, Android, VoiceOver, iPhone. Screenshots in `qa/`. |
