# LabTrend

Type in lab results and medication doses, see each test as a trend on graph paper with medication changes marked on the
same time axis, and share a one-page summary. An offline, single-device tool for people who follow a long-term condition
and for the carers who help them. Rank 7 of the life-admin cohort (`docs/research/2026-12-05-life-admin-cohort.md`).

**Scope disclaimer.** LabTrend shows the numbers the user types. It does not read reports (no OCR), sync with a portal,
set or suggest ranges, interpret values, diagnose, score risk or give medical advice, and it is not a medical record.
The only ranges are the ones the user copies from their own report, labelled "from your report". Words are "above the
range you entered", never "abnormal" or "high risk". No unit conversion and no hidden rounding of typed values. There is
no AI feature and no third-party analytics. The app sends anonymous usage statistics (app opens, session length, feature
counts) to our own server, never your results; Settings has an off switch (`docs/TELEMETRY.md`).

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$29/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few months
of store analytics.

## What is in it

- Home: a full-bleed graph-paper chart (span 3 months, 1 year or All; default 1 year), the latest value at 44pt with its
  date, change from the previous result and place against the user's range, test chips that switch the chart (160 ms
  cross-fade), recent results, and one primary action, Add result. Tap or scrub points; each point has a 44pt hit area
  and a light selection haptic. "View as table" shows the same values as text, and is the default at large text sizes.
- Test: name (editable starter names without ranges), unit, optional low and high "from your report", decimals 0 to 3.
- Result: test, date, value typed as a decimal and stored as an integer mantissa at the test's decimals (5.7 at one
  decimal is 57), unit, lab, note. "Save, next test" keeps the date for typing a printout. Too many decimals are rejected
  inline.
- Medications: name, dose and unit, schedule text, start date and optional end date. Each start, dose change and stop is
  a dated event shown as a dashed marker. States Active and Stopped, with Change dose, Stop, Resume and Edit.
- Summary: pick up to six tests and a span, share a one-page PDF (small chart and last three values per test, medication
  list with change dates). Footer: "Typed by the user. Not a medical record or advice."
- People: optional, first name or initials only; each person's tests, results and medications are separate.
- Since 2026-12-17: the result form shows the last value and a non-blocking "Check the decimal point" note for a value
  10× or a tenth of it; a spoken confirmation after each save; test chips with a neutral up/down/no-change symbol; and a
  last-backup-file status in Settings (stored in the existing `preferences` table, no schema change).
- Settings: people, chart default span, CSV export, JSON backup and restore (whole collection validated, replace needs
  confirmation), delete all (confirmed twice), privacy and support links, scope note.

## Data and math rules

Values are integer mantissas at the test's decimals; basis points for percent change; ISO local dates. Change = v - p.
Percent change = round-half-up(|v - p| x 10,000 / p) once, sign restored (so a rise and the matching fall round alike),
and is not shown when p is 0. Band: within (low <= v <= high), above, below, or no range. A result typed in a unit other
than the test's current unit is never compared with the range and never converted: the chart breaks the line and labels
the unit change. Decimals are locked once a test has results. The state of a medication is derived from its end date
(Active unless an end date has arrived), and stop, resume and dose changes are validated in the repository against the
stored row inside the transaction.

Stored locally (SQLite): the optional first name of each person; tests (name, unit, range, decimals); results (date,
value, unit, lab, note); medications (name, dose steps, unit, schedule, dates); the chart default. No dates of birth,
record numbers or diagnoses are asked for.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements, children deleted explicitly). `src/services` holds the PDF share
and file export. `src/ui/chart` draws the chart from Views (no SVG package); the PDF uses inline SVG built in the
domain. `app/` holds the expo-router screens.

## Run and test

Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1`; launch with `-LabtrendDemo on`, optionally `-LabtrendDemoTest hba1c|ldl|egfr|vitd` and `-LabtrendDemoRoute medications|summary`. Never active in store builds.

```sh
npm run ios -w @foundry/labtrend
npm test -w @foundry/labtrend
npm run typecheck -w @foundry/labtrend
npx --no-install eslint apps/labtrend
node scripts/check-pro-vertical-apps.mjs labtrend
```

## Differences from existing apps

- medication-checklist: LabTrend leads with a trend chart, not today's doses (hierarchy); a full-bleed chart over test
  chips, not a checklist (composition); graph paper and dashed markers, not pills (imagery); scrubbing points, not
  ticking doses (interaction).
- aquarium-water-parameters prototype: person-scoped health records with dose markers and a printable summary, not tank
  readings.

## Known gaps

Competitor screenshots and observed-user timing are TODO (human). Dedicated `pill`, `arrowUp` and `arrowDown` symbols
are not in the icon registry yet: the app uses `medical`, `chevronUp` and `chevronDown`. The new-result animation fades
the new point and segment in over 220 ms rather than drawing the segment along its length. DESIGN.md says the chart is
drawn with `react-native-svg`; this app has no SVG package, so it is drawn from Views.
