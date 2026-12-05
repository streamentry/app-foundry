# DryTrace QA

Record only what was actually run. Put captures in `qa/`. Engineering candidate: none of the device items below
have been run yet.

## Automated (run before every build)

- `npm test -w @foundry/drytrace` — tenths parsing, validators, point status, trend, sparkline series, equipment
  days, job summaries and ordering, reading edits, closing, CSV escaping, backup round-trip and rejection, PDF
  escaping, reminder time and palette contrast.
- `npm run typecheck -w @foundry/drytrace`, ESLint on `apps/drytrace`,
  `node scripts/check-pro-vertical-apps.mjs drytrace`.

## Device checklist (iOS + Android, light + dark)

### First run and empty
- [ ] Clean install opens Jobs with "Start a job" and the button "Start your first job". Settings opens.
- [ ] Start a job with only a name: saved; loss date defaults to today; the job opens with "Add your first room".
- [ ] A room with no points shows "No points yet" and "Add a moisture point". The footer button reads
      "Add a moisture point to start" and is disabled.
- [ ] Job name empty: error "Job name is required" and the form keeps its values.

### Populated and daily readings
- [ ] Add 3 rooms and 15 points with goals. Each point row shows material, location, latest value, goal, status
      word and sparkline.
- [ ] Take today's readings: steps through every point in room order with a large field, the previous value and the
      goal; "Save and next point" advances; the next point slides in (instant with Reduce Motion on).
- [ ] Skip a point: it stays NOT READ TODAY. Previous point returns without losing the earlier entry.
- [ ] Time to record 15 points is under 2 minutes.
- [ ] Reading field rejects 14.25, -1, 1e2, 10000 and letters; accepts 0, 12, 14.2 and 14,2.
- [ ] Re-entering today's value for a point changes it, shows the edit time and first value in history, and the PDF
      marks it with an asterisk.
- [ ] A reading at or below the goal turns the point AT GOAL (word and bar), also when the reading is from an
      earlier day. A point without a goal reads NO GOAL SET.
- [ ] Sparklines show falling bars and a dashed goal line; bars at or below goal are drawn in the dry colour.
- [ ] Future dates are refused for readings, loss date and equipment.

### Point, equipment and closing
- [ ] Point screen shows history newest first with day numbers, "Above goal" or "At or below goal", and edits.
- [ ] Edit goal and meter mode; changing mode does not convert readings. Delete point confirms and states the
      reading count.
- [ ] Equipment: place, edit, remove date; days match `(removed − placed) + 1` and the on-screen formula;
      still-on-site units count to today. Delete asks first. Deleting a room keeps its equipment with no room.
- [ ] Close job with all points at goal: simple confirmation. With points above goal: warning with the count; the
      job moves to Closed and says "early". Reopen returns it to Active.

### Errors, export, backup, restore, delete all
- [ ] Share drying log (PDF) opens the share sheet; the PDF has the job header, reading grid per room (10 days per
      table), equipment table with formulas and the scope note. Text such as `<b>` in names prints literally.
- [ ] CSV exports open the share sheet; cells beginning `=`, `+`, `-` or `@` open as text in a spreadsheet.
- [ ] Save a backup, delete all, restore: every job, point, reading (including edit trail) and equipment unit returns.
- [ ] A hand-edited or non-DryTrace JSON file is rejected with a clear message and nothing changes. A cancelled
      picker or cancelled confirmation changes nothing.
- [ ] Delete all records asks twice; after the second confirmation Jobs shows the empty state.
- [ ] Save failure (simulate by a full device or read-only store if possible) keeps typed values in the form.

### Reminders
- [ ] Permission is requested only when the switch is turned on. Denied: message explains, switch stays off, the
      app keeps working.
- [ ] Granted: one daily notification at the chosen time appears in the pending list; changing the time moves it;
      closing every job removes it; switching off removes it.

### Accessibility and layout
- [ ] VoiceOver and TalkBack: job cards, point rows and equipment rows read as one sentence with status in words;
      history rows read day, date, value and edit trail; every control has a role and label.
- [ ] Largest Dynamic Type and font scale 200 percent: no clipped text; the sparkline and status wrap under the point
      text; the 56pt reading field still fits.
- [ ] Touch targets are at least 44pt on iOS and 48dp on Android.
- [ ] RTL layout (Arabic pseudo-locale): rows, tags and footers mirror correctly.
- [ ] Light and dark: status words, goal line, tags and buttons are legible in dim light.
- [ ] iPad and landscape: content column stays at most 720pt wide.
- [ ] Performance: cold start, input feedback, slow frames and memory against the budgets in `DESIGN.md` with 50
      jobs and one job of 40 points and 10 days.
