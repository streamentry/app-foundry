# ColdHold QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/coldhold` — temperature conversion and rounding, keypad, band checks at exact boundaries,
  the corrective-action rule, board status and sort, checklist reset, CSV escaping, text summary, backup round trip and
  rejection, palette contrast.
- `npm run typecheck -w @foundry/coldhold`, `npx eslint apps/coldhold`, `node scripts/check-pro-vertical-apps.mjs coldhold`.

## Device checklist (iOS + Android, light + dark)

First run and empty
- [ ] Clean install shows "Add your first fridge"; no crash with an empty database; the starter corrective actions exist
      under Settings, Corrective actions.
- [ ] "Add starter units" adds three units with SET LIMITS; tapping one opens its form; recording is impossible until a limit is set.
- [ ] Add a unit: name, Cold/Hot, tap the "41°F / 5°C max" chip (fills 41.0 in °F or 5.0 in °C), interval, save.

Recording
- [ ] Tap a unit: keypad sheet opens; two taps plus digits records a reading; initials are remembered next time.
- [ ] Keypad: ± toggles sign, one decimal only, three whole digits, backspace; digits keep order in an RTL language.
- [ ] Reading exactly on the maximum is IN RANGE; 0.1 above is not (check in both °C and °F).
- [ ] Out-of-range: panel "Out of range — what did you do?" appears; Save stays disabled until an action is chosen; note optional.
- [ ] With the action list emptied, an out-of-range reading cannot be saved and the panel says to add an action.
- [ ] After saving out-of-range: "Recheck in 30 min" offered; permission asked only now; on deny the message says so and the app still works.
- [ ] Granted: notification arrives after about 30 min (or set the system clock); tapping opens the app. Unit shows OUT OF RANGE until an in-range reading; that reading shows as the recheck in the log; the pending reminder is cancelled.
- [ ] Marker slides to its place in 200 ms after a save; with Reduce Motion on it appears in place.

Board
- [ ] Never-read unit is DUE NOW; after saving it is OK; set interval 1 h and wait or move the clock: it returns to DUE NOW on app focus.
- [ ] Order: out of range, due now, set limits, OK; Cold above Hot.
- [ ] Status is always readable as words with colour removed (grayscale / Increase Contrast).

Checklist, log, units
- [ ] Add starter tasks; tick with initials and time; tapping a done task asks before un-ticking; all tasks start unticked after midnight.
- [ ] Edit tasks: rename, remove (confirmed), add per phase.
- [ ] Log shows days newest first with actions, notes and recheck lines; "Show 14 earlier days" loads more; empty state is honest.
- [ ] Export CSV for a date range and all readings: opens the share sheet; in a spreadsheet a note like `=1+1` shows as text and −18.0 is a number.
- [ ] Share a text summary: message reads correctly, states it is not an official record.
- [ ] Delete a unit: confirmation states how many readings go with it.

Settings and data
- [ ] Switch °C/°F: board, record sheet, unit form and log all follow; limits keep their meaning.
- [ ] Backup, delete all (two confirmations), restore round-trips units, readings, rechecks, tasks and ticks; a malformed or edited file is rejected with nothing changed.
- [ ] Delete all removes initials and cancels pending recheck reminders, and the starter corrective actions return.
- [ ] Privacy and Support links open the Tini Apps pages.

Accessibility and layout
- [ ] VoiceOver / TalkBack: each board row reads name, kind, status word, last reading, limits and next check; keypad keys have names; the value display reads the number; the band bar is skipped.
- [ ] Largest Dynamic Type / font scale: the keypad stays on screen (spacing shrinks first), no clipped readings.
- [ ] 44pt / 48dp targets on keys, chips, rows and links; iPad and landscape keep the column at most 720pt wide.
- [ ] RTL (Arabic or Hebrew): start/end layouts mirror; the band scale still reads low to high; digits stay left to right.

Performance (signed release build, iPhone SE 3rd gen and Pixel 6a, 12 units and about 26,000 readings)
- [ ] Cold start to first usable board, tap-to-feedback, slow frames, peak memory and download size against the budgets in `DESIGN.md`.

## Results

| Date | Build | Device | Result |
| --- | --- | --- | --- |
| — | — | — | No device run yet. Automated tests only. |
