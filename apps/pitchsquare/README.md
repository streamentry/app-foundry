# PitchSquare

An offline roofing takeoff and estimate tool for individual roofing contractors and estimators, from the
free-first pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`). Internal codename; the name
needs a trademark and App Store availability check before release.

**Job:** turn roof plane measurements into squares, waste and bundles, price them from the contractor's own price
list and share a PDF estimate. The product direction, formulas and anti-patterns are in `DESIGN.md`.

## Scope and disclaimer

PitchSquare does arithmetic on the lengths, pitches, waste, quantities and prices the user enters. It does **not**
measure anything: no aerial imagery, no augmented reality, no accuracy claim. It ships no supplier prices and no
copyrighted tables. An estimate is not an invoice, and the app is not a building-code, safety or legal tool.
Every number shows its working so the estimator can audit it against a hand calculation.

## Launch and pricing

The app launches **free**: no billing library, no paywall and no purchases (see "Monetization" in `AGENTS.md`).
A target of **$49.99 per month is an unvalidated hypothesis** for a human to test after a few months of store
analytics. Nothing in the app depends on it.

## Data model (`src/domain/`)

All stored quantities are integers.

- **Job**: client, address, date, units (imperial or metric), waste in basis points (default 1000 = 10 %), bundles
  per square in tenths (default 30), tax in basis points, estimate validity in days, notes and five linear runs
  (eaves, rakes, ridges, hips, valleys).
- **Plane**: name, footprint length and width, pitch as rise in 12 (0 to 24, 0 is flat).
- **Price item**: name, unit (square, bundle, linear foot, each, lump sum), a quantity source and an optional price.
- **Estimate line**: a copy of a price item on one job, with an optional typed quantity.
- Lengths are stored as **tenths of an inch** (the design brief says integer inches; tenths keep metric entries to
  the centimetre without drift). Money is cents.

Formulas: slope factor = sqrt(rise^2 + 144) / 12; sloped area = footprint x factor, rounded half up to 0.01 sq ft
per plane; squares = area / 100; squares with waste = area x (1 + waste) / 100, rounded half up to 0.01; bundles =
squares with waste x bundles per square, rounded up. Line amount = quantity x price, tax = subtotal x rate, both
rounded half up to the cent.

Estimate lines copy name, unit and price from the list when added, so later price edits do not change an estimate
already shared. Backups (`pitchsquare-backup`, version 1) are validated as a whole (shapes, bounds, duplicate ids,
foreign keys) before a confirmed, transactional replace. CSV export neutralises spreadsheet formulas.

## Design

"Drafting table": blueprint-paper palette, serif job titles (Charter on iOS, serif on Android), tabular numerals,
ruled takeoff rows with a pitch-triangle glyph drawn from Views at the true rise-to-run ratio, and a summary block
under a double rule. Palette contrast is unit tested (`tests/palette.test.mjs`).

## Run

```sh
npm run ios -w @foundry/pitchsquare      # native build
npm test -w @foundry/pitchsquare         # domain, CSV, backup, report and palette tests
npm run typecheck -w @foundry/pitchsquare
```

## Release status

An engineering candidate, not a release candidate. See `QA.md` and `STORE-LISTING-DRAFT.md`. It has not been run on
a device. Signed builds, physical-device QA, measured performance budgets (`DESIGN.md`), independent review and
explicit human authorization are all still required (`docs/RELEASE.md`).
