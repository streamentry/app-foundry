# UnitMinute QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, with reduce motion on and off, and once in a right-to-left locale. Nothing below has
been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/unitminute`: the 8-minute rule table and working lines, leftover allocation and ties (including a
  500-case property check), dial geometry, the session and claim state machines (valid and invalid), minute editing,
  the 12-hour review flag, amended copies, never-reused session numbers, claim forms and comma-decimal input, CSV
  escaping, backup round trip and rejection, report escaping, palette contrast.
- `npm run typecheck -w @foundry/unitminute`, `./node_modules/.bin/eslint apps/unitminute`,
  `node scripts/check-pro-vertical-apps.mjs unitminute`, `node scripts/check-ui-copy.mjs`.
- 2026-12-19: `minutesToNextUnit` (table and 0–200 sweep), `daySummary`, announcement wording and `appealDeadlines` are covered by `npm test -w @foundry/unitminute`.
- Claim search/status filters: `npm test -w @foundry/unitminute` covers `filterClaims` by client code, payer, dates, denial/write-off notes, amount and status word plus status filters.

## Device script

### First run, empty and error states

- [ ] Clean install: Today shows "Set up your services", the rule line and its source, and one service field. Start with
      no code is rejected. Two equal codes are rejected. Add service stops at three.
- [ ] After setup, the dial is empty, the caption reads "Tap a service to start", and the pills show the codes.
- [ ] With no client code the pills and Start are disabled and "Enter a client code to start." shows.
- [ ] Delete every service in Settings: Today shows the timer symbol, "No services yet" and Add service.
- [ ] Claims with none tracked shows the document symbol, "No claims tracked" and one Add claim button.
- [ ] Sessions with none shows the history symbol and "No sessions yet".
- [ ] Simulate an unreadable database: Today shows "Your records cannot be opened"; Save copy opens the share sheet; Reset
      asks twice.
- [ ] Airplane mode: everything works, no network prompt appears.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Timing

- [ ] One tap from launch (with a remembered client code) starts a pill; the ring starts filling and the caption names it.
- [ ] Tapping another pill switches; tapping the running pill does nothing. An untimed pill shows a check and is added once.
- [ ] Pause stops the clock and shows Resume. Resume restarts the last timed code. Force-quit while running and reopen:
      the same session is still running with the right elapsed time.
- [ ] Crossing 8 minutes in a lap pulses the tick once with a selection haptic. With Reduce Motion: no pulse, the ring
      updates per minute.
- [ ] After 15 minutes the ring starts a new lap and the centre keeps the total.
- [ ] Largest text size: the dial shrinks and the minutes and units sit below it. RTL: the ring still fills clockwise and
      the pills and legend mirror.
- [ ] Leave a timer running past 12 hours (change the device clock): a banner appears; Review time stops it; the segment
      is flagged and cannot be logged until its minutes are edited.

- [ ] While timing 23 min: "15 min to unit 3" under the dial; at 37 min "1 min to unit 3"; VoiceOver reads it in the
      dial label. With VoiceOver on, crossing 38 min announces "Unit 3 reached"; tapping an untimed service does not.
- [ ] With no session running and sessions earlier today, the day summary shows their sessions, minutes and units; a
      session with an open tie shows "1 waiting on a tie choice" and its units are not added.

### Units and logging

- [ ] 23 min of A and 12 min of B: 2 units, A 1 and B 1, working lines read as in the README. 7 minutes alone gives 0
      units; 8 gives 1; 23 gives 2; 38 gives 3.
- [ ] Three codes of 10 minutes: "Tie — you choose"; Log is disabled until two are chosen; the choice is saved; editing a
      segment's minutes clears the choice.
- [ ] Two untimed services add 2 units and are listed under the timed codes.
- [ ] Edit minutes shows the resulting units before saving. 1,441 and letters are rejected.
- [ ] Log session confirms, then the session is read-only (no edit buttons, no Discard). Amend asks for a reason, makes a
      finished copy that points to the original, and the original is unchanged.
- [ ] Discard confirms; the next session number skips the discarded one.
- [ ] Double-tapping any action (pill, Finish, Log, Save) does one thing.

### Claims

- [ ] Add a claim with 1,250.50 (and 1.250,50 in a comma locale): the list shows the right amount. Zero, negative and three
      decimals are rejected. Submitted before the service date is rejected.
- [ ] Submitted shows Mark paid and Mark denied only. Denied shows Appeal and Write off. Appealed shows Mark paid, Mark
      upheld and Change date. Upheld shows Write off. Paid and written-off show no actions.
- [ ] Write off needs a reason. Outstanding on the Claims screen equals the denied plus appealed amounts and drops when a
      claim is paid.
- [ ] Appeal by shows "you set this" and days left; a past date shows "days past" with the overdue symbol; every status
      has a symbol and a word.
- [ ] The currency cannot change once a claim exists.
- [ ] Claims shows "1 appeal date passed" (overdue symbol) and "2 appeals due within 7 days" (clock symbol) for open
      claims with those dates; paid, written-off or undated claims are not counted; with none, no row shows.

### Share, data and accessibility

- [ ] Day sheet for a date with sessions opens the share sheet with a PDF showing minutes, working and the rule source; a
      date with none says so.
- [ ] CSV opens in a spreadsheet; a payer typed as `=1+1` shows as text. Backup then Restore on a second device restores
      everything; a hand-edited or wrong file is rejected with a plain message and nothing changes.
- [ ] Delete all asks twice and returns to first run.
- [ ] VoiceOver and TalkBack read every control, the dial ("N timed minutes, N units, lap N"), each pill ("timed" or
      "untimed, counts once") and each chip's word. Targets are at least 44pt / 48dp. Light and dark contrast looks right.

| 2026-12-16 | Release simulator build (`expo prebuild` + `xcodebuild`, JS entry-…) | iPhone 17 Pro simulator, iOS 26.5 | Fresh native build succeeded; seeded settings, 3 labels and 5 claims (submitted, denied with appeal date, appealed, paid, written off; outstanding $134.00). Captured claims light/dark and filtered-search light/dark with query "blue" + Denied showing "Showing 1 of 5 claims" to `/Volumes/SANDISK-Data/app-foundry-builds/unitminute/qa/`. Filtered state used temporary initial-state and `/claims` redirect; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 6,000-session/1,500-claim performance run yet. |
