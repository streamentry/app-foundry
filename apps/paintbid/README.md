# PaintBid: room measurements to a priced painting quote

Free offline app for solo painters and small crews. Rank 1 ("Painter quoting") in
`docs/research/2026-12-06-opportunity-scoring.md`, built as a member of the trades cohort
(`docs/research/2026-12-05-trades-cohort.md`). Product spec: `DESIGN.md`.

**Job:** measure a house in one walk and hand over a numbered quote the same day. A quote is a list of rooms. Each
room card leads with its paintable area, and everything priced flows from area x coats x the painter's own rate.

**Who it is for (assumption, unobserved):** painters with one to five people who quote on site.

## Scope and disclaimer

PaintBid does arithmetic on measurements and prices the painter types. It has **no built-in rates, coverage figures,
labor tables or regional prices**, and it is not legal, tax or accounting advice. An acceptance is a **record** (name,
date, method, note), not an electronic signature, and nothing is described as binding. No AI estimating, photo
measuring or payment collection.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.paintbid`.
- **Free first.** No billing library, no gate, no paywall. The report's target price of $39/month is an
  **unvalidated hypothesis** for a human to test after a few months of store analytics. It is not in the app or listing.
- Offline: no account, no third-party analytics. The only network traffic is anonymous usage statistics (Settings switch, on by default; `docs/TELEMETRY.md`). `expo-print` makes the PDF; `sms:` and `tel:` open the
  system apps.
- Units: feet or metres, chosen in Settings and stored per quote (fixed once a quote has rooms). Dimensions are integer
  hundredths, areas hundredths of a square unit, money cents, tax and markup basis points, labor whole minutes.

## Rules the code enforces (`src/domain/`)

- Walls = round(2 x (L + W) x H / 100) minus openings (count x area each), floored at zero. Ceiling = round(L x W / 100).
  Each line prices as round-half-up(area x coats x rate / 100), once, with BigInt.
- Paint: containers = round up(coat-area / coverage); materials = containers x price plus an optional markup in basis
  points. Walls and ceiling count as coat-area; trim, doors and windows do not.
- Totals: rooms + materials, minus the discount (capped at the subtotal), plus tax on the remainder.
- Home search and status filter (`filterQuotes`): matches quote number, customer, phone, address or room names
  without changing stored order; selected chips carry a check icon and a live "Showing X of Y quotes" count. Deleted
  draft numbers remain visible when unfiltered, and the New quote action remains reachable when only deleted rows
  exist.
- Room checks (`roomChecks`, `surfaceChecks`): advisory warnings when openings cover the whole wall or nothing is
  priced; Save is never blocked. Copy room (`copyRoom`, `nextRoomName`) copies the saved room with fresh ids and the
  next free name, within the 40-room limit. `roomFieldsChanged` drives the "Discard changes?" guard on the room sheet.
- Status machine: draft -> sent -> accepted or declined; any non-accepted quote can be void with a reason. Only
  drafts are editable or deletable. Accepted quotes are read-only; change one by duplicating it.
- Numbers (PB-0001) come from one counter that only rises. A deleted draft leaves a tombstone and the list shows
  "PB-0004 deleted draft". Delete-all keeps the counter. Backups are rejected if a number repeats or the counter would
  reuse one.
- Backup parse validates the whole file (shapes, bounds, duplicate ids, status/record agreement, numbers, size cap)
  before anything is written. CSV cells starting with `= + - @ tab CR` get a leading apostrophe. PDF HTML escapes every
  interpolated string.

## Differences from existing apps

Matches `DESIGN.md`. Against CabQuote: hierarchy (room area first, money second), composition (room cards built from
measurements, not price-book chips), interaction (dimension fields, surface toggles and coat steppers) and imagery (a
drawn room pictogram). Against BidWalk: area-driven painting, not allowance-driven remodel selections.

## Deviations from the brief (simplest reading)

- One paint product per quote. Windows have their own per-window rate beside doors. Labor time accepts `1:30` or
  `1.5` hours. The count-up and the stepper pop use plain timing (120 to 160 ms), not a spring.
- Rates and paint are saved on each quote, and "Use for new quotes" in the rates screen keeps them as defaults.

## Run

```sh
npm run ios -w @foundry/paintbid          # native build
npm test -w @foundry/paintbid             # domain + palette tests (Node, no device)
npm run typecheck -w @foundry/paintbid
npm exec --no-install eslint apps/paintbid
```

## Store screenshots

`EXPO_PUBLIC_DEMO_SEED=1` Release simulator builds can show fictional quotes from `src/demoData.ts` (in memory only,
never written to SQLite) when launched with `-PaintbidDemo on`; `-PaintbidDemoRoute quote|breakdown|room` opens that
screen on the demo draft. Store builds (`scripts/store/local-build.sh`) unset the variable, so the seed is unreachable.

## Release status

Engineering candidate. No device run, no PNG icons yet (SVG sources are in `assets/`), no signed builds, no measured
budgets. See `QA.md`, `QA-checklist.md`, `STORE-LISTING-DRAFT.md` and `docs/RELEASE.md`. Submission needs explicit
human authorization.
