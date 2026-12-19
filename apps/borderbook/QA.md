# BorderBook QA

Record only what was actually run. Screenshots go in `qa/`. Run every step on iOS and Android, in light and dark, at the
default and the largest text size, and with reduce motion on and off. Nothing below has been run on a device yet.

## Automated (run before every build)

- `npm test -w @foundry/borderbook`: travel-day modes, rolling, calendar-year and fixed windows, leap years, distinct
  dates across places, states and the near setting, planned-trip preview, trip overlaps, year presence and band layout,
  month counts, amount and rate parsing by currency exponent, comma-decimal input, half-up conversion, year high-water,
  aggregate against the threshold with a missing rate, CSV escaping, backup round-trip and rejection, report escaping,
  palette contrast.
- `npm run typecheck -w @foundry/borderbook`, `./node_modules/.bin/eslint apps/borderbook`,
  `node scripts/check-pro-vertical-apps.mjs borderbook`, `node scripts/check-ui-copy.mjs`.

## Device script

### First run, empty and error states
- [ ] Clean install: Home shows "You set the rules" with Add a rule and Skip. Skip reaches Home; Add a rule opens the rule form.
- [ ] Home with no rules shows the gauge symbol, "No rules set" and Add rule. With no trips it shows the travel symbol, "No trips yet" and one Add trip button.
- [ ] Simulate an unreadable database: Home shows "Your records cannot be opened", Save copy opens the share sheet, Reset asks twice.
- [ ] The app works in airplane mode. No network, location or notification prompt appears at any point.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configured). It is on at first launch; turning it off survives a restart; the app works the same either way.

### Rules and counting
- [ ] Add a rule with two places, limit 90, rolling 180 days, travel days Both. Empty name, no places, limit 0, limit "9.5" and window length 0 are each rejected inline.
- [ ] Trip FR 1 to 10 March counts 10 days (Both), 9 (Arrival only), 9 (Departure only), 8 (Neither). A same-day trip counts 1 unless Neither.
- [ ] A trip you are still on counts through today and not tomorrow; turning off Still there needs an exit date.
- [ ] FR 1 to 10 March plus ES 10 to 15 March under one rule with Both reads 15 days used, not 16.
- [ ] A trip straddling the window start counts only its days inside. A 29 February trip counts the leap day.
- [ ] Calendar-year and Fixed windows show their dates on the gauge's VoiceOver label.
- [ ] Gauge states: left above the near setting reads Within with a check; 1 to the setting reads Near limit with a clock; 0 reads At limit with a warning triangle; below 0 reads "over by n" with Over. The arc is full and the big number is the amount over.
- [ ] Changing the near setting in Settings changes the status on Home at once.
- [ ] Each gauge that is not over shows "From today: n days in a row (to <date>)"; check two rules by hand. An over rule shows no such line.

### Trips
- [ ] Add trip: place picker searches by name or two-letter code; one tap chooses and closes. Names follow the device language.
- [ ] Exit before entry, overlap in the same place (either end), and a note with 8 or more digits are blocked inline; the overlap message names the clashing trip.
- [ ] Two trips in different places may share a date; the band cell shows the later arrival's code and a corner mark.
- [ ] Editing and deleting a trip updates the gauges and the band. Delete asks first.
- [ ] Open a trip you are still on: End today saves it with today's exit in one tap and the sheet closes. Turning off Still there starts the exit date on today.
- [ ] Each trip row starts with the place's badge (same pattern and code as its year-band cell); planned trips have a dashed badge.
- [ ] With VoiceOver on, Save trip speaks "Trip saved." and the new days left of each changed rule.

### Year band and months
- [ ] The band scrolls sideways and opens near today; today has a heavy outline; planned days are dashed. Months are labelled.
- [ ] Each place has a pattern (solid, diagonal, dots, cross) and a code; the legend lists name, pattern and code. No flags anywhere.
- [ ] Saving a trip fills new cells left to right in about 200 ms and the gauge arc sweeps. With Reduce Motion both update instantly.
- [ ] At the largest text size the year switches to the month list with days per place. The Band and Months chips switch either way.
- [ ] RTL: the band starts on the leading edge and the chevrons point the right way.

### Plan
- [ ] Plan trip: a two-week trip shows each rule's peak, "Adds n days" and "Over from <date>" where it would break a limit; rules for other places read Not affected.
- [ ] The preview in the trip form updates as dates change. A saved planned trip does not change any gauge.
- [ ] Mark taken asks first, then the trip counts in the gauges. A planned trip that now overlaps a taken one in the same place is refused with the clashing trip named.

### Balances
- [ ] Add account: a nickname of digits (8 or more) is rejected; an invalid currency is rejected. Add balances for several dates; a second balance on the same date replaces the first (the form says so).
- [ ] Year high-water per account is the largest entered that calendar year; switching year changes it.
- [ ] Set threshold, then add a rate for a foreign account: the total converts (for example EUR 12,345.67 at 1.0842 reads 13,385.18) and reads "above" or "below" by the difference. Without the rate the line reads "Add a EUR rate for <year> to compare" and no verdict shows.
- [ ] JPY accepts whole amounts only; a 3-decimal currency accepts 3 decimals. Comma-decimal device: "1.250,50" and "1,0842" are accepted; figures display with a comma; CSV and PDF keep ".".
- [ ] Changing the home currency is refused while rates or a threshold exist.
- [ ] Deleting an account asks first and names the number of balances removed.

### Files and settings
- [ ] Make PDF opens the share sheet; text with "<" and "&" in a note, rule name and nickname renders correctly. The scope note shows.
- [ ] Export CSV opens the share sheet; a note starting "=" appears as "'=...".
- [ ] Save backup then Restore backup replaces records after confirmation. A tampered, wrong-format, overlapping or oversized file is rejected with nothing changed.
- [ ] Delete all asks twice; afterwards Home shows the first-run screen. Privacy and Support open the Tini Apps pages.

### Accessibility
- [ ] VoiceOver and TalkBack read every control with a label; each gauge reads name, used, limit, left, status and window; the band reads one summary and the month list reads each month.
- [ ] Targets are at least 44pt on iOS and 48dp on Android. No state is conveyed by colour alone.
- [ ] Every button label is one to three words and verb first; full meaning is in the spoken label.
