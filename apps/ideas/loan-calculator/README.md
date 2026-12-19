# Loan Calculator: Payline

**ASO cohort rank 13/20 · 130 · unpublished research MVP.**

See the monthly payment and total interest for a loan.

## Run

```sh
npm ci
npm run idea:start -- loan-calculator
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, calculator workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Loan name; Amount borrowed; Annual rate %; Term in months.

**Bespoke build needed before promotion:** Amortization schedule, extra-payment scenarios, side-by-side compare. Estimates only, not financial advice.

## Market

**Target:** Borrowers comparing a car, personal or home loan. **Primary keyword:** `loan calculator` (secondary: `mortgage calculator`, `amortization`).
Competition scan score 6.38 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
