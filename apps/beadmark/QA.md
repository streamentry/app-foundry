# BeadMark QA

Record only what was actually run. Screenshots go in `qa/`.

## Automated (run before every build)

- `npm test -w @foundry/beadmark` — dates, continuity (window, lead, boundaries, rejected counts, corrections),
  ticket stats, reminder plan, validation, uniqueness, CSV escaping, backup round-trip and rejection, draft
  building, palette contrast.
- Board count filters: `npm test -w @foundry/beadmark` covers `filterContinuityBoard` for Lapsed / Due soon / OK, process filtering, row status recomputation and empty results.
- `npm run typecheck -w @foundry/beadmark`, `npx eslint apps/beadmark`,
  `node scripts/check-pro-vertical-apps.mjs beadmark`.

## Device checklist (iOS + Android, light + dark)

### First run and empty states

- [ ] Clean install: board shows "Start with a welder." and the footer reads "Add welder". No counters.
- [ ] Add welder: stamp and name required; duplicate stamp (different case) is refused; after saving, the qualified
      process form opens.
- [ ] Welder with no qualified process shows "Add a qualified process to track continuity" on the board and detail.
- [ ] Log inspection with no project: "Add a project" prompt, no ACCEPT/REJECT footer. Projects list empty state reads correctly.
- [ ] Welder detail and project detail with no tickets say so.

### Logging

- [ ] A rejected weld with defect and note logs in under 40 seconds (time it with a stopwatch).
- [ ] REJECT without a defect type shows an error and logs nothing. ACCEPT ignores the defect choice.
- [ ] Future date is refused. Joint ID is required. Process not qualified for the welder shows the help text, still logs.
- [ ] Project, position and WPS carry over from the previous ticket; welder pre-selects the most urgent process.
- [ ] Stamp scales 1.15 to 1 over about 160 ms with a success haptic. With Reduce Motion on, it appears without scaling.
      Screen closes by itself afterwards. No haptic on errors or ordinary taps.
- [ ] Ticket opens read-only: no edit or delete anywhere. "Log a correction" prefills; after logging, the original shows
      "replaced by a correction", the board and rates update, and "Corrected by" / "Corrects" links work.
- [ ] A ticket that was already corrected offers no second correction.

### Continuity

- [ ] Hand-check five welder and process pairs against a paper log: last use, window end, days left, status word.
- [ ] A rejected weld restarts the window. Lapse date shows DUE SOON (not LAPSED) and "0 d left"; next day LAPSED.
- [ ] Changing the window or lead days in Settings moves the board immediately. Invalid values (0, 1.5, -3, 1e2, blank) are refused.
- [ ] Board order: soonest lapse first, welders with no qualification last. 60 welders and 10,000 tickets stay smooth.
- [ ] Tap Lapsed, Due soon or OK count: only matching process chips and welders with a match remain, row edge/status reflects the filtered process, selected readout shows SHOWING and spoken selected state, tapping it again or another count changes the filter; zero-count readouts are disabled; global counts stay visible.
- [ ] Status is always readable as words (OK, DUE SOON, LAPSED), also in grayscale.

### Records, export and recovery

- [ ] Welder or project with tickets cannot be deleted (explained); without tickets it can, after a confirmation.
- [ ] Remove qualified process asks for confirmation and keeps tickets.
- [ ] Defect types: add, duplicate refused, remove asks for confirmation, last one cannot be removed.
- [ ] Project CSV and all-tickets CSV open the share sheet; formulas in joint ID, notes and names are neutralised in a spreadsheet.
- [ ] Backup, delete all data (two confirmations, cancel at each stage changes nothing), restore round-trips welders,
      qualifications, projects, defect types, tickets, corrections and settings.
- [ ] Malformed, foreign, newer-version and inconsistent backup files are rejected with no change to current records.
- [ ] Delete all data restores the starter defect types and default window.

### Reminders

- [ ] Permission is asked only when the switch is turned on. Denied: message shown, the app keeps working.
- [ ] Pending notifications (lead and last-day) match the board; they update after logging a ticket or changing the window.
- [ ] Turning the switch off cancels them. Delete all data cancels them.

### Accessibility and layout

- [ ] VoiceOver / TalkBack: board rows read as one button with status in words; process panels and ticket cards read fully;
      ACCEPT / REJECT buttons announce their effect; the stamped result is announced.
- [ ] Largest Dynamic Type / font scale: stamps never clip, process chips wrap, ACCEPT/REJECT text shrinks to fit.
- [ ] 44pt (iOS) and 48dp (Android) targets for chips, rows, buttons and pickers.
- [ ] RTL language: layout mirrors (start/end), dates stay readable.
- [ ] iPad and landscape: content column stays at most 720pt wide.
- [ ] Offline (airplane mode): everything works; the app works fully offline. Anonymous usage statistics wait in a queue and are sent later.

## Results

| Date | Build | Device | Result                                       |
| ---- | ----- | ------ | -------------------------------------------- |
| —    | —     | —      | No device QA has been run on this candidate. |

| 2026-12-16 | Release simulator build (`xcodebuild`, JS entry-…) | iPhone 17 Pro simulator, iOS 26.5 | Fresh build succeeded after `pod update --no-repo-update`; seeded 5 welders / 5 qualified processes (2 lapsed, 1 due soon, 2 OK, 1 unqualified). Captured home light/dark and filtered-lapsed light/dark with Lapsed selected (SHOWING) showing only 2 lapsed processes to `/Volumes/SANDISK-Data/app-foundry-builds/beadmark/qa/`. Filtered state used temporary initial filter; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 60-welder/10,000-ticket performance run yet. |
