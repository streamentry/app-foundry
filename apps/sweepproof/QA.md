# SweepProof QA

Record only what was actually run. Screenshots go in `qa/`. Full release scoring uses `QA-checklist.md`.

## Automated (run before every build)

- `npm test -w @foundry/sweepproof`: dates and weekday masks, site validation, picker search matching (name, address,
  contact name and formatted phone digits), visit state machine (start, results, finish, void, addenda, unfinished),
  missed-day derivation, history, report summary, CSV escaping, HTML escaping, contact links, backup round-trip and
  rejection, palette contrast.
- `npm run typecheck -w @foundry/sweepproof`, `npx eslint apps/sweepproof`, `node scripts/check-ui-copy.mjs`,
  `node scripts/check-pro-vertical-apps.mjs sweepproof`.

## Device checklist (iOS + Android, light + dark)

- [ ] Clean install: Today shows the business-name card and the "No sites yet" empty state with Add site. Save name and Skip both dismiss the card.
- [ ] Add site: name required; weekdays default Mon to Fri; setting one window time fills the other; phone and email validated.
- [ ] Empty checklist shows "No tasks yet" and Add task; the first task offers starter area names and creates the area.
- [ ] Home states: Expected, In progress, Done, Done with issues, Unfinished (visit older than 24 h), Missed (with date), Not expected; each shows a symbol and a word.
- [ ] Progress ring shows done out of expected, fills in 200 ms, jumps with Reduce Motion on.
- [ ] Start visit: two taps from launch (Start visit, then the site). A site with an open visit resumes it.
- [ ] Which site picker: defaults to Expected today with count; switches to All sites; searches by name, address, contact name and phone digits with formatting ignored; shows live count; Clear search, Nothing expected today (Show all sites) and empty states work; list stays smooth with 60 sites.
- [ ] Pick site with TalkBack/VoiceOver: search field label and hint, radio chips with checked state, result count live region, each row reads "Start/Resume a visit at [site]".
- [ ] Timer keeps counting after the app is killed and reopened (stored start time).
- [ ] Done / Skip / Issue: pill slides in 140 ms with a selection haptic; Skip needs a reason chip; Issue needs a note; Clear result returns to not marked.
- [ ] Area done-all: shown only while the visit is in progress and the area has not-marked tasks; marks only those Done (Skipped and Issue unchanged); the banner's Undo returns exactly those tasks to not marked; the banner clears when a single task changes.
- [ ] Visit bar: segments match the counts; the legend pairs a symbol, word and count and wraps at the largest text size; VoiceOver/TalkBack reads the bar once as "n done, n skipped, n issues, n not marked".
- [ ] Spoken confirmations: each Done/Skip/Issue/Clear, a done-all and Finish are announced once, only after the save succeeds.
- [ ] Backup reminder: no banner with no visits or in the first 14 days; banner after 14 days without a backup file; Back up opens the share sheet and records the date shown in Settings; dismiss hides it until the next launch.
- [ ] Finish visit asks for confirmation, mentions tasks not marked, success haptic, returns Today with the ring updated.
- [ ] Closed visit: no task controls; Add addendum saves a dated entry; the original results are unchanged.
- [ ] Void visit: reason required, confirmation shown; the visit stays in History marked Void and is excluded from report counts and does not cover a missed day.
- [ ] Unfinished visit: banner, Close visit with an end time before the start is refused, future end time is refused.
- [ ] History: visits newest first with counts; missed days appear as Missed with the date.
- [ ] Report: this month, last month, custom range; summary counts match History; Share PDF opens the share sheet; the PDF carries the exact disclaimer line; Text and Email open sms and mailto with the summary; they are disabled without a phone or email.
- [ ] A site name containing `<b>x</b>` renders as text in the PDF.
- [ ] CSV export opens the share sheet; a note beginning `=` is neutralised in a spreadsheet; missed rows are present.
- [ ] Backup, Delete all (two confirmations), Restore round-trips everything; a malformed or foreign file is rejected with no change.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.
- [ ] Delete site, area and task each ask for confirmation.
- [ ] Unreadable database shows the error banner with Export backup and Reset data (confirmed).
- [ ] VoiceOver / TalkBack: state chips read as words; the ring reads "n of m sites done today"; task controls read as a radio group with the task name; footers are reachable.
- [ ] Largest text: state words never truncate; Done / Skip / Issue becomes a labelled list; footers stay above the keyboard.
- [ ] Right-to-left: pill slide direction and chevrons mirror; layouts use start and end.
- [ ] iPad and landscape: content column stays at most 720pt wide.
- [ ] Locale: dates and times follow the device language and 12 or 24-hour setting; week start setting reorders the weekday toggles.
- [ ] Performance dataset (60 sites, 3,000 visits, 40,000 results): cold start, slow frames and memory against `DESIGN.md` budgets.

## Results

| Date       | Build                                       | Device                            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-06 | Source only                                 | None                              | Automated domain and palette tests, typecheck, lint and Metro bundle only. No device or simulator run yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-12-16 | Release simulator build (JS entry-8df5054…) | iPhone 17 Pro simulator, iOS 26.5 | Build succeeded with prebuild + xcodebuild. Seeded 6 sites (5 expected today, 1 not expected) and captured home-light and pick-site light/dark to `/Volumes/SANDISK-Data/app-foundry-builds/sweepproof/qa/`; picker verified: search field, Expected today (5)/All sites (6) chips, 5 sites count, expected-first window order, light and dark contrast. Headless simulator had no tap injection, so picker capture used a temporary `/pick-site` launch redirect (source restored; final build rebuilt). No physical device, Android emulator, VoiceOver/TalkBack, large-text or performance-dataset run yet. |
