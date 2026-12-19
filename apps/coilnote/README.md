# CoilNote — HVAC readings log

A field notebook for HVAC service readings. The technician types six temperatures at a unit and CoilNote shows
superheat, subcooling and temperature split, each with its formula and the substituted values, then keeps the visit
in that unit's history. Part of the pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`).

**Target customer:** residential and light-commercial HVAC technicians. **Current alternative:** mental arithmetic, a
gauge app tied to one brand of probes, or notes on an invoice.

## Scope disclaimer

CoilNote records what the user enters and does subtraction on it. It has **no pressure-temperature tables**, does not
suggest a charge, does not diagnose a system and makes no claim about codes, standards or compliance. Targets are
values the user enters from the equipment manufacturer. Result words (WITHIN TARGET, HIGH, LOW, NO TARGET SET)
compare a figure with the user's own target and nothing more. Local-only: no account, no third-party analytics or
notifications. The only network traffic is anonymous usage statistics (Settings switch, on by default; `docs/TELEMETRY.md`).

## Launch and price hypothesis

Under the free-first policy (`AGENTS.md`) the app launches **free**: no billing library, gate or paywall. The target
price in the cohort document ($39.99/month) is an **unvalidated hypothesis** for a human to revisit after a few
months of App Store Connect and Play Console analytics. Nothing in the app depends on it.

## Data model (`src/domain`)

- **Equipment**: label, site (groups the home list), kind, make, model, serial, refrigerant label (free text),
  metering device, filter size, location note, targets.
- **Targets**: superheat target ± tolerance, subcooling target ± tolerance, split minimum–maximum. All optional, in
  integer tenths of a Fahrenheit degree.
- **Visit**: date, seven optional temperatures (suction sat/line, liquid sat/line, return, supply, outdoor ambient) in
  integer tenths of °F, refrigerant added in integer tenths of oz or g, notes, and a snapshot of the unit's targets
  so history is judged against the targets in force on the day.
- Formulas: superheat = suction line − suction sat; subcooling = liquid sat − liquid line; split = return − supply.
- Celsius is display and entry only. Conversions round half away from zero in integer arithmetic. Differences are
  taken on the displayed (rounded) numbers and status is judged on those same numbers, so the on-screen working adds up
  by hand in either unit.
- Input is strict: at most one decimal, `.` or `,` accepted, no exponents, thousands separators or extra decimals.
  Unreadable input shows an inline error and is never coerced.
- CSV export prefixes text cells that start with `= + - @ TAB CR` with `'`. Numbers the app writes itself stay real
  numbers (a negative superheat is `-2.0`, not text).
- Backup (`coilnote-backup` v1) is validated as a whole before any write: shapes, bounds, ids, duplicate ids, visit to
  equipment links, target consistency, size caps. Restore replaces all data in one transaction after confirmation.

## Recent UX improvement (2026-12-16)

- Home now has a **Find a unit** search over label, site, make, model and serial (same `matchesQuery` helper as the
  new-check picker), keeping matching site groups, a live "Showing X of Y units" count, and a No matching units state
  with Clear search. Tests cover filtered grouping and sorting.
- Market comparison (from `DESIGN.md`): probe-brand gauge apps tie readings to one equipment list and invoices hold
  no searchable service history; CoilNote keeps its per-unit history offline while making the 300-unit home list
  searchable by the identifiers a tech already has on the nameplate.

## Design

See `DESIGN.md`: the manifold on paper, blue low side and red high side, large monospace readouts, 150 ms crossfade
(instant with reduced motion), palette contrast unit tested. Deviations from the brief are recorded in `QA.md`.

## Run and test

```sh
npm run ios -w @foundry/coilnote          # native build
npm test -w @foundry/coilnote             # domain + palette tests (Node, no device)
npm run typecheck -w @foundry/coilnote
npm exec --no-install eslint apps/coilnote
node scripts/check-pro-vertical-apps.mjs coilnote
```

## Release status

An engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device
QA, measured performance budgets (see `DESIGN.md`), independent review, store records and explicit human
authorization. The name is an internal draft pending an originality and App Store availability check.
