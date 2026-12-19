# LabTrend — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** People living with a long-term condition, and the carers who help them, who get
blood-test printouts several times a year and want to see whether a number is moving before the next appointment.
Many have low vision or tremor; charts must have a text equivalent, large hit targets on points, and status in words.
Minimal identifiers by design: an optional first name per person, no dates of birth, record numbers or diagnoses.

**One job the first screen must accomplish:** Show the trend of the one or two results the user follows most, and add
the newest result.

**Current alternative, point of improvement, and competitor screenshots:** A folder of printouts, a patient portal
that shows one result at a time, or a spreadsheet. LabTrend draws the user's typed results over time with their
medication changes marked on the same axis, and prints a one-page summary to bring to an appointment. Competitor
captures: TODO (human).

**Design thesis and enduring principles:** *The graph-paper chart.* The top half of the first screen is one large
line chart on faint graph paper; a row of test chips switches it. Medication changes are vertical dashed markers on
the same time axis, so cause-and-timing questions can be asked visually. What should endure: values exactly as
typed, ranges copied from the user's own report, no interpretation, and a table behind every chart.

**Distinct content hierarchy / primary action flow:**
1. Home: chart (last 12 months by default; 3 m, 1 y, all) with a scrubber; the latest value large under it with its
   date and change from the previous result. Test chips below; then the most recent results list. Primary action:
   Add result.
2. Test (analyte): name (free text, with editable starter names only, e.g. "HbA1c", "LDL", "eGFR", no ranges), unit
   (free text), optional low and high from the user's report (labelled "from your report"), decimals (0–3).
3. Result: test, date (ISO local), value typed as decimal and stored as integer mantissa with the test's decimals
   (5.7 at 1 dp → 57), lab label, note. Change = v − previous (same decimals). Percent change in basis points =
   round-half-up((v − p) × 10,000 / p), not shown when p = 0. Band state: WITHIN (low ≤ v ≤ high), ABOVE_YOUR_RANGE,
   BELOW_YOUR_RANGE, NO_RANGE. Words used are "above the range you entered", never "abnormal" or "high risk".
4. Units: results with a different unit than the test's current unit are never converted; the chart breaks the line
   and labels the unit change.
5. Medications: name, dose amount (integer mantissa + decimals), dose unit, schedule text, start date, end date
   (optional). Each start, end or dose change is a dated event shown as a marker; states ACTIVE or STOPPED.
6. Summary: pick up to six tests and a date span; one-page PDF with a small chart and last three values per test,
   the medication list with change dates, and a footer: "Typed by the user. Not a medical record or advice."
7. People: optional, for carers tracking more than one person (first name only). Each person's data is separate.
8. Settings: people, chart default span, JSON backup and restore (whole collection validated; oversized or malformed
   files rejected; existing data kept unless the user confirms replace), CSV export, delete all data (confirmed
   twice), privacy and support links, scope note.

**Typography / type scales / number treatment:** Latest value 44pt semibold tabular with the unit at 17pt beside it;
chart axis labels 12pt muted; test chips 15pt medium. Values always show the stored decimals (5.0, not 5).

**Semantic light + dark palettes:** Graph-paper blue-grey and petrol (workers verify every pair at ≥ 4.5:1 and adjust
minimally). No red is used: outside-range is information, not alarm.
- Light: canvas `#EEF3F5`, panel `#FFFFFF`, well `#DEE7EB`, ink `#121A1E`, muted `#45545B`, rule `#CBD7DC`,
  accent `#155E75`, onAccent `#FFFFFF`, within `#1E6B3A`, outside `#8A5A00`, noRange `#5E6670`, grid `#DCE6EA`.
- Dark: canvas `#0E1416`, panel `#161E21`, well `#1F2A2E`, ink `#EAF2F4`, muted `#A3B4BA`, rule `#2C393E`,
  accent `#7FD0E6`, onAccent `#06222B`, within `#7FD19A`, outside `#F0C070`, noRange `#A8B0B8`, grid `#1C272B`.

**Shape / spacing / density:** Chart panel is full-bleed edge to edge with 0 radius (paper), other panels 10pt radius.
Points are 10pt dots with 44pt invisible hit areas; the user's range is a tinted band, not lines. Medium density.

**Art direction, image roles, and sources:** No photography, no anatomy, no hearts or drops implying a condition.
Icons: `chart`, `addCircle`, `pill` (new), `calendar`, `document`, `person`, `arrowUp`/`arrowDown` (new), `info`.
App icon concept: a rising-then-levelling line over three faint grid lines with one dashed vertical marker (no
letters).

**Motion and reduced-motion equivalent:** Switching tests cross-fades the line over 160ms; adding a result draws the new
segment over 220ms. Reduced motion: instant swap. The scrubber fires a light selection haptic per point.

**First run, empty, loading, success, offline, error and recovery states:** First run: add the first test (name and
unit) or skip. Empty home: chart symbol, "No results yet", Add result. One result shows a single labelled point and
"Add another result to see a trend". No network states. A value with too many decimals is rejected inline. An
unreadable database offers backup export before reset.

**Entry checks and feedback (2026-12-17):** Under the value field the result form shows the test's last value and
date. A value ten times or a tenth of the last one (same unit) adds one warning line, "Check the decimal point": it is
about typing, never about health, and never blocks Save. After a save, screen readers hear "<test> <value> <unit> saved
for <date>". Test chips carry a neutral chevron up / chevron down / minus for each test's latest change (no colour
coding; the spoken label says "latest up"). Settings shows how old the last backup file is (warning symbol and words
when there is none or it is over 90 days old); no notifications.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for delete, share
sheet for PDF/CSV. Chart is drawn with `react-native-svg`; every chart has an accessible "View as table" toggle and
an accessibility summary ("6 results, latest 5.7 %, down 0.3 since March"). Android uses Material Symbols.

**Localization / RTL / dynamic-type checks:** The interface is in 34 languages (2026-12-19), chosen once at launch from
the device language (English otherwise), from the typed table in `src/i18n/`. Range words stay neutral in every
language ("above the range you entered"), and the disclaimers keep their full meaning. Test names, units, CSV headers
and the backup format are never translated. Numbers and dates via `Intl` in the app language; comma-decimal input
accepted. Time runs from the leading edge in RTL; the PDF summary carries `lang` and `dir`, with values, units and
dates isolated left to right. At large text, axis labels thin out and the table view is offered first.

**Comparison ring (2026-12-19):** with a point selected, the previous result in the same unit gets a hollow ink ring
(shape, not colour), so the comparison behind the change line is visible on the chart. No ring for a first result or
the first after a unit change.

**Usability targets:** Typing a 6-result printout takes under 2 minutes. A user can say whether a test went up or down
since last time in under 5 seconds. The summary PDF fits on one A4 or Letter page for six tests.

**Three design anti-patterns / explicit do-not-copy list:** (1) No interpretation, risk scores, "normal" ranges,
advice or diagnosis wording. (2) No OCR, portal sync, AI or sharing with a provider. (3) No unit conversion or hidden
rounding of typed values.

**Differences from closest apps (four of six dimensions):** vs medication-checklist: *hierarchy* (trend chart first vs
today's doses), *composition* (full-bleed chart over chips vs a checklist), *imagery* (graph paper and markers vs
pills), *interaction* (scrubbing points vs ticking). vs aquarium-water-parameters prototype: person-scoped health
records with dose markers and a printable summary, not tank readings.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 2 people, 40 tests, 4,000 results
over 15 years and 60 medication events. Flow: open the app, switch between three tests, add a result, make the
one-page PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
