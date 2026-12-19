# LabTrend QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, with reduce motion on and off, and in a right-to-left language. Nothing below has
been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/labtrend`: parsing and comma-decimal input, exact mantissa and display text, percent change
  rounding, bands, unit breaks, chart layout fractions, medication state machine, validation, CSV escaping, backup
  round-trip and rejection, accessibility summary, summary HTML escaping and caps, palette contrast.
- `npm run typecheck -w @foundry/labtrend`, `npx --no-install eslint apps/labtrend`,
  `node scripts/check-pro-vertical-apps.mjs labtrend`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states
- [ ] Clean install: "Add your first test" with the chart glyph, starter names and unit chips. Add test is disabled until
      a name is typed. Skip goes to the empty home.
- [ ] Empty home (no tests): chart symbol, "No tests yet", one Add test button. With a test but no results: "No results
      yet" and one Add result button, and no pinned footer.
- [ ] One result: a single labelled point and "1 result, ... Add another result to see a trend."
- [ ] Simulate an unreadable database: "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Results and chart
- [ ] HbA1c, 1 decimal, range 4.0 to 5.7: type 5.7, 5.8, 5.0, 3.9. Values read 5.7, 5.8, 5.0, 3.9 with bands Within your range,
      Above your range, Within your range, Below your range, in words with a symbol (no red anywhere).
- [ ] Typing 5.75 shows the inline error and Save stays disabled. A comma-decimal device accepts 5,7.
- [ ] Change line: after 5.7 then 5.4 it reads "Down 0.3 (-5.26%) since <date>". A previous value of 0 shows no percent.
- [ ] Scrubbing across the chart selects points with a light haptic each; the large value switches to "Selected".
- [ ] Switching test chips cross-fades in about 160 ms; with Reduce Motion it swaps instantly. A new result fades in over
      about 220 ms.
- [ ] A result typed with a different unit breaks the line, shows "Unit: % to mmol/mol" and has "No range" as its band.
- [ ] 3 months, 1 year and All change the window and the date labels. View as table lists the same values plus
      medication changes; it is the default at the largest text size and the axis labels thin out.
- [ ] Screen reader: the summary line reads "6 results, latest 5.7 %, down 0.3 since March" and each point reads value,
      date and band. Time runs from the leading edge in a right-to-left language.
- [ ] Save, next test keeps the date, clears the value and moves to the next test chip. Edit and delete a result (confirmed).

- [ ] Result form: with a previous HbA1c of 5.7 %, the form shows "Last: 5.7 % · <date>". Typing 57.0 shows "10× the
      last value. Check the decimal point." and 0.5 shows "A tenth of the last value…"; Save stays enabled. A different
      unit shows no note.
- [ ] With VoiceOver/TalkBack on, Save and "Save, next test" speak "<test> <value> <unit> saved for <date>".
- [ ] Test chips on Home show chevron up, chevron down or a minus for the latest change and read "<test>, latest up".

### Tests, medications, people
- [ ] Decimals are locked once a test has results. Changing the unit offers "Relabel" or "Keep as typed".
- [ ] Add a medication with a start date: Active chip. Change dose adds a dated step and a chart marker. Stop on a date
      before the last change is rejected; a valid stop shows Stopped, disables Change dose, and Resume restores Active.
- [ ] Dashed markers appear on the chart on the dates of start, change and stop.
- [ ] Add a second person: person chips appear on Home; results and medications stay separate. Deleting a person asks twice.

### Summary and data
- [ ] Summary: pick six tests, share a PDF; it fits one Letter or A4 page, shows the footer, and escapes odd characters.
- [ ] CSV opens in a spreadsheet; a note starting with = is shown as text; negative changes stay numbers.
- [ ] Backup, then Delete all (two confirmations), then Restore replaces everything. A malformed or oversized file is
      rejected with a message and nothing changes. Cancelling the replace confirmation keeps the data.
- [ ] Settings > Your data reads "No backup file yet" with a warning symbol; after Save backup it reads "Backup file
      made <today>" with the backup symbol. Delete all and Restore clear it.
- [ ] Double-tapping Save or any share button runs the action once.

### Accessibility and performance
- [ ] Every control has a role and label, hit areas are 44pt on iOS and 48dp on Android, text scales with the system.
- [ ] Budgets in `DESIGN.md` measured on signed release builds (cold start, input feedback, slow frames, memory, size)
      with 2 people, 40 tests, 4,000 results and 60 medication events.
