# BorderBook

A manual day counter per place and rule window, with a log of foreign balances against a threshold the person types in.
An offline tool for remote workers, frequent travellers and people living between two countries. Rank 6 of the life-admin
cohort (`docs/research/2026-12-05-life-admin-cohort.md`). Product spec: [`DESIGN.md`](DESIGN.md).

**Scope disclaimer.** Your own counts. Not tax, residency or immigration advice. BorderBook counts dates the user types,
against limits, windows and thresholds the user enters. It ships no limits, no rule tables, no thresholds and no exchange
rates, and it has no residency, visa, tax-treaty or account-reporting logic, forms or advice. It never requests location
access and never links to a bank. Account balances are logged under a nickname; the app asks people not to enter account
or passport numbers and rejects nicknames and notes that hold eight or more digits.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$34/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few months
of store analytics.

## What is in it

- Home: one gauge card per rule (a 240-degree arc, the rule name in serif, "used 74 of 183", days left or "over by n",
  a status word with a symbol), then a year band, then Trips, Plan and Balances tiles and the latest trips. Add trip is
  the one primary action.
- Trips: a place from the ISO 3166-1 list (names from `Intl.DisplayNames`, no flags), an entry date, an exit date (open
  while the person is still there; an open trip counts through today) and a note. Trips in the same place may not overlap;
  the clashing trip is named inline.
- Rules (all user-entered): name, one or more places, limit in days, a window (ROLLING N days ending today, CALENDAR_YEAR,
  or FIXED start and end, all inclusive) and a travel-day mode (both, arrival only, departure only, neither).
- Counting: used is the number of distinct local dates in the window on which the person was in any of the rule's
  places, after the travel-day mode. Left is limit minus used. States: WITHIN (left above the near setting), NEAR (1 to
  the setting, default 14, a display choice), AT_LIMIT (0), OVER (below 0). Planned trips never count until marked taken.
- Plan: planned trips show as dashed cells. The preview recomputes each rule's peak used across the planned dates, how
  many days the trip adds, and the first date a rule would go over. Mark taken asks first.
- Balances: accounts (nickname and currency), dated balance entries in minor units, the year's high-water per account,
  exchange rates per currency per year in micro-units, and a threshold. Converted is `round-half-up(balance x rate /
  1,000,000)` after aligning minor-unit exponents (JPY 0, USD 2, KWD 3). The total of converted high-waters reads "above
  your threshold by $X" or "below by $X", and is withheld while a needed rate is missing.
- Share: a PDF year summary (trips, per-rule counts, balance high-waters) and a CSV of trips, balances, rates and rules.
- Settings: near-limit setting, home currency, JSON backup and restore (whole collection validated; oversized or
  malformed files rejected), CSV, delete all (confirmed twice), privacy and support links.

## What is stored

On the device only, in a local SQLite database: trips (place code, dates, note), rules, account nicknames and currencies,
balance entries, exchange rates, one threshold, and two display settings. No accounts. The app also sends anonymous usage statistics (app opens, session length, feature counts) to our own server, never your entries; Settings has an off switch (`docs/TELEMETRY.md`).
Backup and export files are created only when the person asks and are plain JSON or CSV they control.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements; transitions and overlaps are checked against stored rows inside
the transaction). `src/services` holds PDF share and file export. `app/` holds the expo-router screens.

## Run and test

```sh
npm run ios -w @foundry/borderbook
npm test -w @foundry/borderbook
npm run typecheck -w @foundry/borderbook
./node_modules/.bin/eslint apps/borderbook
node scripts/check-pro-vertical-apps.mjs borderbook
```

## Differences from existing apps

- DayTally draft (single-trip inclusive day count): BorderBook shows several rule gauges, each over its own window and
  places (hierarchy); a gauge stack above a year band, not one counter (composition); serif rule names over system sans
  (typography); and a planned-trip preview against every rule (interaction). Resolve the overlap before release.
- ShiftCalendar: days here are places with rules, not work shifts.
- Trades cohort apps: no line items, totals bar or documents.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization. A human also reviews
every claim and the privacy statement before any store submission.
