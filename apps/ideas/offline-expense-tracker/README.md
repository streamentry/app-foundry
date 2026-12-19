# Expense Tracker: Pennyline

**ASO cohort rank 5/20 · 124 · unpublished research MVP.**

Log each expense in seconds and see the month at a glance.

## Run

```sh
npm ci
npm run idea:start -- offline-expense-tracker
```

## Current scope

Shared offline Idea Lab renderer: typed inputs, local CRUD, ledger workflow, CSV and confirmation-gated JSON export/restore. No account, billing or notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: What for; Amount; Category; Date; Note.

**Bespoke build needed before promotion:** Keypad entry, monthly category bars, multi-currency per entry, CSV export. Not accounting or tax advice.

## Market

**Target:** People who want to log spending without a bank login. **Primary keyword:** `expense tracker offline` (secondary: `money manager`, `spending tracker`).
Competition scan score 6.58 on 2026-12-13; search popularity not yet measured. See [the research](../../../docs/research/2026-12-13-offline-aso-top20.md).

[Design brief](DESIGN.md) · [Listing draft](store.json) · [QA checklist](QA-checklist.md). Name not cleared; no native build or store publication claimed.
