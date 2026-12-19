# LiftSheet: an inspection sheet that becomes a repair estimate

Part of the trades cohort (`docs/research/2026-12-05-trades-cohort.md`, rank 2). A standalone Tini Apps product with its
own design brief (`DESIGN.md`), data model and store identity.

**Job:** inspect a customer's car system by system, price what needs work on the same sheet, and record the
customer's decision on each line.

**Who it is for (assumption, unobserved):** mobile mechanics and one-to-three bay shops who today use a paper checklist
and a text message with a price.

## Scope and disclaimer

LiftSheet records what the user grades and types and adds it up in whole cents. It is **not** a safety, roadworthiness
or repair-quality tool and never grades anything itself. The user types every labor time, rate and part cost: there are
no labor-time guides, parts catalogue, OEM data, VIN decoding or price lookup. A decision is a **record** (name, date,
method, note); it is not an electronic signature. It does not sync, does not send anything to a customer by itself,
and gives no legal, tax or accounting advice.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.liftsheet`.
- **Free first.** No billing library, no gate, no paywall, no subscription copy (`AGENTS.md`, free-first policy). The
  cohort report's target price of $59/month is an **unvalidated hypothesis** for a human to test after a few months of
  store analytics; it is not in the app or the store listing.
- Offline. No account, no third-party analytics, no notifications, no device permissions. The only network traffic is anonymous usage statistics (Settings switch, on by default; `docs/TELEMETRY.md`). `expo-print` makes
  the PDFs. Call and Text open the phone and messaging apps through `tel:` and `sms:` with the text ready.
- Photos (the report's wedge) are deferred: they need a camera permission and a storage budget (trades cohort doc).

## Rules the code enforces (`src/domain/`)

- **Money and time are integers.** Cents, quantities in hundredths, rates in basis points, labor in whole minutes.
  Labor = round-half-up(minutes x rate per hour / 60). Part = round-half-up(qty x unit x (1 + markup)), one rounding.
  Fee and sublet = qty x amount. Tax is applied once to each subtotal (approved, awaiting, declined, quoted), rounded
  half-up. Every line shows its formula. A line total above 100,000,000.00 is refused.
- **Grades are the user's.** A system starts NOT GRADED and only a tap sets OK, WATCH or FIX. Estimate lines go on WATCH
  or FIX systems (or are general lines); a system that carries lines cannot be set back to OK.
- **Decision state machine:** a line is PENDING, APPROVED or DECLINED. Pending becomes approved or declined only with a
  full record (name, real date, method). A decided line is locked; it can only be reopened to PENDING (the record is
  cleared, after a confirmation). Decided lines cannot be deleted. The repository re-checks every write.
- **Inspection numbers are never reused.** A counter only goes up. Deleting an inspection stores a tombstone and the
  home screen lists skipped numbers. Restore and delete-all never lower the counter (a restore keeps the larger of the
  two), so a number already issued on the device is never reissued. A backup is rejected if a number repeats, is both
  live and deleted, or is not below the counter.
- **VIN check:** a 17-character VIN is checked against the published North American ISO 3779 check digit. A mismatch
  shows "Check digit does not match — verify the VIN" as a warning, never a block.
- Backup parse validates the whole file (shapes, bounds, duplicate ids, foreign keys, line-to-system links, number
  rules) with a 10 MB size cap before anything is written; restore is one transaction after confirmation.
- CSV cells starting with `= + - @ tab CR` get a leading apostrophe; amounts are unsigned. PDF HTML escapes every string.

## Recent UX improvement (2026-12-16)

- Home **Open** and **Awaiting decision** board counters now toggle filters (selected counter shows a checkmark and
  spoken selected state; tap again to show all). A header search opens a field matching number, vehicle label, plate,
  VIN, customer or phone digits ignoring formatting. The section header reports "X of Y" in a live region, and an
  empty result shows No matching vehicles with Clear filters.
- Market comparison (from `DESIGN.md`): shop-management suites let advisors search a customer or plate and queue jobs
  awaiting authorization; paper checklists have no index at all. LiftSheet keeps its inspection-first, offline model
  but now matches that quick queue lookup with one-tap Awaiting decision and plate/VIN/customer search.
- Pure `filterSummaries` in `src/domain/inspection.ts` covers the query and filter combinations. Simulator light/dark
  captures and a native build are recorded in `QA.md`; physical-device timing and Android QA remain open.

## Differences from existing apps

Closest Foundry app: CabQuote (the same cohort). Differences, matching `DESIGN.md`:

- **Hierarchy:** a state rail and an "awaiting decision" badge lead; CabQuote leads with money owed.
- **Composition:** one vertical inspection surface where pricing opens under the graded system; CabQuote is a line builder.
- **Typography:** heavy state words (OK, WATCH, FIX in 15pt caps) against CabQuote's tabular totals.
- **Interaction:** a three-state thumb control (it wraps to a labelled list at large text); CabQuote uses price-book chips.

## Run

```sh
npm run ios -w @foundry/liftsheet       # native build
npm test -w @foundry/liftsheet          # domain + palette tests (Node, no device)
npm run typecheck -w @foundry/liftsheet
npx --no-install eslint apps/liftsheet
node scripts/check-pro-vertical-apps.mjs liftsheet
```

## Release status

Engineering candidate. Not device-tested, no PNG icons yet (SVG sources in `assets/`), no signed builds, no measured
performance budgets. See `QA.md`, `QA-checklist.md`, `STORE-LISTING-DRAFT.md` and `docs/RELEASE.md`. Store submission
needs explicit human authorization.
