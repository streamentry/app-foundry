# ScaleRota QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/scalerota` — domain (dates, feeding day, refusal streak, shed gaps, weight/length
  parsing and trend, CSV, backup validation, quick-log) and palette contrast in both themes.
- `npm test -w @foundry/pro-access` — entitlement rules.
- `npm run typecheck -w @foundry/scalerota`, `npx eslint apps/scalerota`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install → empty state → add first animal with an interval → tap Fed → tile shows "Ate today" and next feeding day.
- [ ] Fed / Refused / Shed each show the undo snackbar; Undo removes exactly that entry; it disappears after ~6 s.
- [ ] Quick-log does not reorder tiles; Weigh opens the form with weight preselected.
- [ ] Refused twice → tile reads "Refused the last 2 offers"; then Fed → streak clears.
- [ ] Weight form rejects decimals in grams and two-decimal lengths with a clear message.
- [ ] Second animal on free plan opens the Pro screen; existing animal stays editable and loggable.
- [ ] Pro screen without store products shows a notice, never a broken button.
- [ ] Sandbox purchase (monthly and annual), restore on reinstall, cancel → lapse returns to free without data loss.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.
- [ ] Reminders: permission asked only on toggle; one notification at 09:00 on each feeding day.
- [ ] CSV export opens share sheet; formulas in names/notes are neutralised in a spreadsheet.
- [ ] Backup → delete all → restore round-trips; a malformed file is rejected with no change.
- [ ] Delete animal / entry / all records each ask for confirmation.
- [ ] VoiceOver / TalkBack: tile reads name, status in words, meal and feeding lines; quick actions say "Log fed today for …".
- [ ] Reduce Motion on: snackbar appears without sliding. Largest Dynamic Type: tiles and quick bar do not clip.
- [ ] iPad and landscape: content column stays ≤720pt wide.
- [ ] Animal page: weight chart appears from the second weigh-in, newest bar in accent, min/max labels; VoiceOver reads one summary.
- [ ] Care-log filter chips appear with two or more kinds; each narrows the list and the count; deleting the last entry of a kind returns to All.
- [ ] Dates read "4 Dec · 10 days ago" on tiles and the animal page; CSV still has ISO dates.
- [ ] VoiceOver/TalkBack actions on a tile log Fed/Refused/Shed and open Weigh.
- [ ] Restore and Delete all create a recovery copy; Settings → Recovery copy → Undo puts records back; Discard removes it; both ask first.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| 2026-12-04 | Debug, `expo run:ios` | iPad Pro 13 simulator (Xcode 27.2), dark mode | Clean install empty state; add animal "Mango" with a 10-day feeding interval → tile shows NO FEED LOGGED before any feeding; one tap on FED → "0d since last meal", ON ROTA, next feeding in 10 days, with an undo toast; "Add an animal" on the free plan opens the Pro screen; with no IAP products configured the Pro screen shows the "not available" notice. Observed: the first tap after closing a sheet or while the toast was showing sometimes did not register (second tap did) — same as the other cohort apps; recheck on a physical device. Not tested: light mode, refused/shed/weigh flows, undo, purchases, reminders, export/backup, Android, VoiceOver, iPhone. Screenshots in `qa/`. |
