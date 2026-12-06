# SweepProof

A free, offline visit log for small commercial cleaning businesses (offices, clinics, shops). Candidate from
`docs/research/2026-12-06-opportunity-scoring.md` (rank 3, "Commercial cleaning proof"). Engineering candidate, not a
release candidate: `docs/RELEASE.md` still requires signed builds, physical-device QA, performance budgets,
independent review and explicit human authorization.

**Job:** show which sites are expected today and whether each is logged, start a visit in one tap, and give the
property manager a monthly report of what was done, skipped, flagged or missed.

## Scope and disclaimer

SweepProof is a record keeper. It stores what the user enters and the times the phone records. It does **not** verify
that cleaning took place, use location, NFC or photos, track people, or give health, safety, compliance, legal or tax
advice. The report carries the line: "Generated from the cleaner's own records on this device. Times are as recorded
by the phone. Not independently verified." Not in this version: photos (they need a permission and a storage and
backup budget), GPS or geofencing, NFC check-ins, notifications.

## Launch and price

Launches **free** with no billing, per the free-first policy in `AGENTS.md`. The research file's target price is an
**unvalidated hypothesis** to revisit only after a few months of store analytics. No subscription code exists.

## Data model (`src/domain/`)

- Dates are ISO local dates (`YYYY-MM-DD`), timestamps are epoch milliseconds, expected weekdays are a 7-bit mask
  (bit 0 = Sunday), windows are minutes since midnight, durations are whole minutes (half up).
- **Site**: name, address, contact, expected weekdays, optional window, start date. **Area** and **Task** form the
  editable checklist.
- **Visit**: starting a visit snapshots the checklist into task results (`pending`, `done`, `skipped` with a reason,
  `issue` with a note), so later checklist edits never change history. Finishing writes end time and duration. A visit
  open for more than 24 hours reads **Unfinished** and is closed with an edited end time. Closed visits are
  immutable: corrections are dated **addenda**. **Void** needs a reason, stays in history and is left out of counts.
- **Missed days** (`missed.ts`, pure and tested): expected weekdays from the site's start date up to yesterday with no
  non-void visit. Today is never missed until it ends.
- Backup (`backup.ts`/`records.ts`): whole-collection and foreign-key validation, id uniqueness, closed/void
  consistency, a 10 MB cap, strict rejection of anything malformed. CSV (`csv.ts`) neutralises cells starting with
  `= + - @ tab CR`. Report HTML (`reportHtml.ts`) escapes every interpolated string.
- Loading holds all visits and results in memory (budget dataset: 3,000 visits, 40,000 results); edits update state
  per record rather than reloading.

## Run and test

```sh
npm run typecheck -w @foundry/sweepproof
npm test -w @foundry/sweepproof
npx eslint apps/sweepproof
node scripts/check-pro-vertical-apps.mjs sweepproof
cd apps/sweepproof && npx expo start
```

Build output goes to `/Volumes/SANDISK-Data/app-foundry-builds/sweepproof/`, never the internal disk.

## Differences from existing apps

Details and anti-patterns are in `DESIGN.md`.

- vs the `cleaning-schedule` prototype (household chores): hierarchy is expected-versus-done per site rather than a
  chore list; composition is today's sites plus a progress ring rather than a calendar; interaction is a timed visit
  with Done / Skip / Issue rather than a checkbox; imagery is site and area pictograms rather than a plain list.
- vs DryTrace and FlareCheck: a recurring service log with derived missed days, not an inspection with dry goals or
  deficiencies.
