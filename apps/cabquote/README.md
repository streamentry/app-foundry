# CabQuote

Quote on site, record a deposit, issue one numbered invoice. An offline tool for owner-operators of one to five trucks
(plumbing, electrical, HVAC, handyman). Rank 1 of the trades cohort (`docs/research/2026-12-05-trades-cohort.md`).

**Scope disclaimer.** CabQuote records the figures you enter and does the arithmetic. It is not an accounting, tax,
legal or payments tool. Tax is a rate the user enters (off by default, no built-in rates). Deposits and payments are
records the user types in; the app never collects or moves money. An acceptance record is a note (name, date, method,
note), not an electronic signature, and is never described as binding. There are no AI, voice or missed-call features,
no cost databases and no labor-time tables.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$49/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few
months of store analytics.

## What is in it

- Home: To collect, Deposits held and This month's invoiced as three 34pt figures, a job list with status chips
  (Draft, Sent, Accepted, Invoiced, Part paid, Paid, Declined, Void), and New quote.
- Quote: customer picker or quick-add, job address, a line builder (price-book chips or free text; quantity in
  hundredths with a stepper; unit; unit price in cents; Labor, Parts or Fee), optional discount and tax rate, and a
  total bar pinned to the bottom with the single action for the quote's state (Send quote by PDF share sheet or `sms:`).
- Status machine: DRAFT to SENT to ACCEPTED or DECLINED, ACCEPTED to INVOICED, and VOID with a reason for anything not
  invoiced. Only a draft can be edited. Copy quote starts a new draft.
- Deposit on an accepted quote and payments on an invoice. Both are records. Balance = total - deposits - payments.
- Invoice made from an accepted quote as an immutable snapshot. Numbers like INV-0001 are assigned at creation and are
  never reused; a void invoice keeps its number; a deleted draft's quote number is skipped and listed in Settings.
- Visit timer: stores its start time, survives a restart, and writes a labor line in whole minutes only after the user
  confirms the minutes and rate. No background tracking.
- Price book with five editable starter names (names only, no prices), Settings (business details, prefix, terms,
  currency, CSV, JSON backup and restore, delete all with two confirmations, privacy and support links).

## Recent UX improvement (2026-12-16)

- Home now has a **Search and filter** control: search quote number, customer, title, job address, phone digits or
  email; filter by any derived job status (All, Draft, Sent, Accepted, Invoiced, Part paid, Paid, Declined, Void).
  The panel shows a live "Showing X of Y jobs" count, an active key state, Clear and a defined No matching jobs
  empty state. Pure `filterJobs` in `src/domain/summary.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): field-service suites let a dispatcher search customers/jobs and filter unpaid
  or unsent work; paper pads and spreadsheets have no job index. CabQuote stays offline and single-operator-friendly
  while matching that quick lookup with quote/customer/address/phone search and invoice-state filters.

## Money rules

Integer cents, quantities in integer hundredths, tax in basis points, minutes as integers. A line is
`round-half-up(quantity x unit price)` once per line; the subtotal sums the rounded lines; the discount comes off the
subtotal; tax is `round-half-up(taxable x rate)` once on the discounted amount. Each result shows its formula.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite
(WAL, foreign keys, `user_version`, parameterized statements, counters that only go up). `src/services` holds PDF share
and file export. `app/` holds the expo-router screens.

## Run and test

```sh
npm run ios -w @foundry/cabquote
npm test -w @foundry/cabquote
npm run typecheck -w @foundry/cabquote
npm exec eslint apps/cabquote
node scripts/check-pro-vertical-apps.mjs cabquote
```

## Differences from existing apps

- ChangeSlip: CabQuote leads with a pinned total bar and a money-owed home, not a contract ledger (hierarchy); it builds
  lines from price-book chips, not typed line items (composition); it uses tabular system sans, not a typewriter mono
  (typography); it has a solid total bar and panels with an 8pt chip radius, not a slip metaphor (shape).
- Folio prototype: CabQuote is a job tool that ends in one invoice, not a number log.
- Field-service suites lead with dispatch and scheduling; CabQuote leads with the total.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization.
