# Trades cohort (2026-12-05)

Three offline job tools taken from ranks 1, 2 and 4 of `docs/research/gemini-neon-2026-12-05.md`. That report is a
model-generated market scan. Its scores, prices and unit economics are **unvalidated hypotheses**; App Store and vendor
price lists show list prices, not subscribers or revenue.

Under the free-first policy (`AGENTS.md`) every app here **launches free**: no billing library, no Pro gate, no
paywall and no subscription copy. The report's target prices are hypotheses for a human to test after a few months of
store analytics. The report's web-to-app billing, AI receptionist, voice agent, bank linking and OEM labor-data
features are **not built**: they need accounts, a backend or licensed data, which the repo rules exclude.

| Rank | App id | Draft name | Job | Customer | Report's target price (hypothesis) |
| --- | --- | --- | --- | --- | --- |
| 1 | `cabquote` | CabQuote | Quote on site, record a deposit, issue a numbered invoice | Owner-operators of 1–5 truck trades | $49/mo |
| 2 | `liftsheet` | LiftSheet | Vehicle inspection sheet that becomes a repair estimate | Mobile mechanics and 1–3 bay shops | $59/mo |
| 4 | `bidwalk` | BidWalk | Room-by-room remodel estimate with client selections and allowances | Small residential remodelers | $69/mo |

Names are internal drafts. Originality, trademark and App Store name availability need human clearance.

## What was cut from the report, and why

- Missed-call AI agent, AI quoting, voice AI (CabQuote): telephony and inference need a backend and cost per use.
  The user can dictate with the keyboard's built-in dictation.
- OEM labor-time guides, parts-house pricing, VIN decoding service (LiftSheet): licensed or networked data. The user
  types labor hours, rates and parts costs.
- "CoConstruct archive exporter" (BidWalk): needs another vendor's export format that we cannot verify. Not built.
- Photos (LiftSheet): inspection photos are the report's wedge, but they need `expo-image-picker`, camera
  permission and a storage and backup budget. Deferred to a follow-up change with its own measurements.
- Card or ACH payment collection (CabQuote): no payment processing. A deposit is a **record** the user enters.

## Overlap with existing work

- CabQuote vs `apps/ideas/price-quote-history`, `invoice-number-ledger`, `cash-float-count`: those are research
  prototypes (a quote version log, an invoice number log). CabQuote is the job-site flow: a price book, a quote with
  deposit, a conversion to one numbered invoice. It reuses the Folio invoice-reference invariants.
- LiftSheet vs `vehicle-service-history` and the `repair-job-ledger` prototype: those log owner history. LiftSheet is
  the technician's inspection and estimate for a customer's car.
- BidWalk vs `changeslip` (shipped candidate): BidWalk ends at the signed estimate. ChangeSlip starts after it.
  BidWalk does not do change orders, and ChangeSlip does not estimate.

## Domain truth and claims (all three apps)

- Records and arithmetic only. These are **not** accounting, tax, licensing, lien, legal, safety-inspection or
  repair-quality tools and never claim to be.
- A tax or markup is a user-entered rate. Offer no default rates. No statement about what is owed.
- Approval of a quote, estimate or selection is a **record** (name, date, method). It is not an electronic
  signature and never described as binding.
- Money is integer minor units (cents). Quantities are integer hundredths. Percentages are integer basis points.
  Hours are integer minutes. Rounding is half-up, applied once per line, and each result shows its formula.
- Never recycle a document number. A deleted draft's number is skipped and the gap is shown.

## Shared engineering contract

Follow `docs/research/2026-12-05-pro-vertical-cohort.md` (same structure, domain-purity, SQLite, files, palette-test,
accessibility rules), with these differences taken from `main`:

- Use `@foundry/icons` + `expo-symbols` for every icon and `docs/design/ICONS-AND-CONTROLS.md` for every control.
  `npm run ui:copy` must pass.
- Dependency versions match main (expo ~58.1.1, expo-router ~58.0.34, expo-file-system ~58.0.16, expo-sharing
  ~58.0.24, expo-sqlite ~58.0.18, expo-notifications ~58.1.11).
- Reference implementation: `apps/certoak` (structure) with all billing removed.

## Release status

Engineering candidates, not release candidates. `docs/RELEASE.md` still requires signed builds, physical-device QA,
performance budgets, independent review, store records and explicit human authorization of exact build numbers.
