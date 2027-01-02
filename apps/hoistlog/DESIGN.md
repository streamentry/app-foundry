# HoistLog — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Elevator mechanics and small independent elevator contractors who run a route of
buildings and must track recurring tasks per unit (monthly maintenance, periodic tests) and findings that need
follow-up. They work in machine rooms and pits with poor light and need high contrast and large targets.

**One job the first screen must accomplish:** Show this month's route: buildings with units that have overdue or due
tasks, and open deficiencies.

**Current alternative, point of improvement, and competitor screenshots:** Paper maintenance control program logs in
the machine room plus a personal spreadsheet, or a company field-service platform. HoistLog gives the individual
mechanic a route view by building and an honest per-unit task status. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *The hoistway stack.* A building shows its units as vertical shafts side
by side. Each shaft is a column of task cells, coloured and labelled by status, so a whole building's state reads at
a glance. What should endure is user-defined tasks and intervals, findings that stay open until closed, and dated
visits.

**Distinct content hierarchy / primary action flow:**
1. Route (home): buildings sorted by most urgent, each with "2 overdue · 3 due this month · 1 open finding". Action:
   Log visit.
2. Building: address, access notes (free text; the app suggests not storing door codes), then a shaft stack of the
   units. Each unit column shows its ID/designation, type (traction, hydraulic, MRL, freight, LULA, escalator,
   other), and task cells.
3. Unit: identity (state/registry number as free text, capacity, floors served), task list (name, interval months,
   last done, next due, status OVERDUE / DUE THIS MONTH / OK), open findings and visit history.
4. Log visit (modal): building, unit, date, tasks completed (multi-select, which updates last done), callback toggle
   (unscheduled call), work notes, and new findings (description, priority Low/Med/High, and an optional
   "red-tagged / out of service" flag recorded as text, not a safety determination).
5. Finding: open, then closed with a date and resolution. Closed findings remain in history.
6. Task templates: user-editable. The starter list of generic names (Monthly maintenance visit, Annual test,
   Five-year test, Hydraulic oil/leak check, Door equipment check, Pit inspection) has user-set intervals and is
   labelled "confirm against your jurisdiction and MCP".
Next due = last done + interval months, with date-key month math (clamped to month end).

Reminders: an optional monthly local summary on the 1st.

**Typography / type scales / number treatment:** Condensed caps for unit IDs (system condensed, heavy) and a system
sans body. Counts and dates use tabular digits.

**Semantic light + dark palettes:** Machine-room green and brass.
- Light: canvas `#F0F0EA`, panel `#FFFFFF`, well `#E3E3D9`, ink `#1A1D16`, muted `#50554A`, rule `#C8C9BC`,
  accent `#4F6B2A`, ok `#1E6B3A`, due `#8A4B00`, overdue `#AE2328`, finding `#7A3E9D`, onAccent `#FFFFFF`.
- Dark: canvas `#10120D`, panel `#191C14`, well `#23271C`, ink `#EEF0E6`, muted `#B5B9A9`, rule `#373C2D`,
  accent `#B9D48A`, ok `#7FD19A`, due `#FFBA73`, overdue `#FF9C9C`, finding `#D7A8F2`, onAccent `#141A08`.

**Shape / spacing / density:** Shaft columns are 88pt wide with 4pt corners. Task cells are 44pt tall and stacked.
The stack scrolls horizontally when there are more than 3 units on a phone.

**Art direction, image roles, and sources:** None in the app. The icon is an original shaft with car and up/down
chevrons (SVG in-repo). App Store banners (2027-01-02): the hoistway stack as four lit shafts on concrete (header) and
the icon as a brass-and-green object (search), made with Codex image_gen; see `docs/improvements/art-log.md`.

**Icons (2027-01-02):** `@foundry/icons` only. Semibold 20pt symbols in the button's own colour on every button
(Log visit = wrench, Add = add, Save = save, CSV = export table); Settings and Edit are icon-only buttons with spoken
labels; status tags carry overdue / soon / ok / calendar before the word; check boxes draw the `check` symbol. Building
rows lead with a `business` symbol and end with a chevron. Shaft cells stay text-only so the 88pt columns keep their
words. No text glyphs as icons.

**Motion and reduced-motion equivalent:** Native only, plus a light haptic on task toggle.

**First run, empty, loading, success, offline, error and recovery states:** Designed empty states (44pt accent symbol,
one-line title, one-line hint): first run "Add your first building" (business), a building without units "Add the
first unit" (stairs), a unit without tasks "Add tasks from templates" (checklist).

**Log visit speed (2027-01-02):** when the chosen unit has overdue or due-this-month tasks that are not ticked, a quiet
"Pick due tasks" button ticks exactly those (never OK or no-date tasks, never by default); each stays untickable.
Saving a visit is the completion event for the native review request (`@foundry/review-request`: three completions on
three local days, asked on the route after the save, at most once per version and 120 days).

**Platform differences and native components:** Native stack, modal sheets, the OS date picker, multi-select lists,
`Alert` and local notifications.

**Localization / RTL / dynamic-type checks:** 34 in-app languages (2027-01-02) from the typed table in `src/i18n/`
(gridwell/drytrace pattern), chosen from the device language at launch. Unit codes (TRC, HYD, MRL, LULA…), dates
(YYYY-MM-DD), user text, CSV headers and contents, and starter template names (stored data) stay as they are. The shaft
stack reverses order in RTL. Large text switches the stack to a list layout.

**Usability targets:** A mechanic logs a visit completing 3 tasks with 1 finding in under 60 seconds. The route
ordering matches a hand-checked due list.

**Three design anti-patterns / explicit do-not-copy list:** (1) No ASME A17.1 text or claims of code compliance or
safety certification. (2) No storing door or lockbox codes encouraged. (3) No colour-only cells: each cell has a word
or abbreviation.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 80 buildings, 250 units and
6,000 visits. Flow: open the app (route), open a building, log a visit.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
