# CareLedger

A private paper trail for the medical bills, plan statements and care costs a caregiver manages for a parent or
partner. Each bill is put next to the statement (the explanation of benefits, EOB) the user types in, the difference is
shown in plain numbers, and an appeal runs as an editable checklist with a date the user sets. Rank 3 of the life-admin
cohort (`docs/research/2026-12-05-life-admin-cohort.md`). Offline, single device, no account.

**Scope disclaimer.** CareLedger records what the user types and does arithmetic on it. It is **not** medical, billing,
insurance or legal advice and never says a bill is wrong or that anyone was overcharged. It reads no scans, links no
bank, uses no AI, ships no appeal deadlines or payer rules, and moves no money; a payment is a record of one made
elsewhere. No compliance or certification claim is made anywhere. It is not tamper-proof.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$39/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few
months of store analytics.

## What it stores (all on the device)

- A first name or initials for each person the paperwork is for (the app asks for nothing else about them: no member ID,
  no SSN, no birth date, no diagnosis).
- Per bill: provider, service, arrival and due dates, the billed amount and the amount the bill asks for, the typed
  statement (billed, plan allowed, plan paid, your share), a payment record, the appeal outcome, the appeal-by date, the
  checklist and a dated history of notes.
- Care expenses (date, category, amount, first name of who paid, note) and tasks (title, due date, repeat).
- Currency code. The records are not uploaded. Anonymous usage statistics (Settings switch, on by default) are the only data sent. Backups and exports are plain files the user creates and shares.

## What is in it

- Home: a four-station strip (Received, Matched, Appeal, Closed) with a count per station on a dot track, the nearest
  user-set date in one line, and the bills at the selected station sorted by nearest date then oldest received.
- Bill: a paper-trail track whose current dot slides along it (180 ms; it jumps with reduced motion), the 28pt amount,
  the statement panel with the mismatch sentence, one dominant action for the state, the appeal checklist, records and a
  history. Share a one-page PDF.
- State machine: RECEIVED, MATCHED (statement typed), PAY or QUESTION. PAY to PAID (payment record). QUESTION to
  APPEAL_PREP, APPEAL_SENT, DECIDED (overturned, partly, upheld), CLOSED. Open states can be VOID with a reason. Paid,
  closed and void bills are read-only; a correction is a new note. Transitions are re-checked against the stored row
  inside the database transaction.
- Care expenses with month totals, per-payer bars and no split rules; tasks with weekly or monthly repeat (day 29 to 31
  clamps to the month's last day and returns to the anchor day).
- Settings: people, currency (locked once records exist), CSV export, JSON backup and restore (whole file validated,
  nothing overwritten without confirmation), delete all (two confirmations), privacy and support links.

## Rules

Integer cents everywhere, strict money parsing, comma-decimal input accepted (display follows the device, storage, CSV
and PDF keep "."). Mismatch = amount the bill asks for minus your share. Days left = deadline minus today in whole local
days; 7 or fewer is shown as Soon. Month total = sum of that calendar month's amounts. There are no document numbers, so
there is no number counter to keep; record ids are random and never reused.

## Recent UX improvement (2026-12-16)

- Home now has a **bill search** over every station: provider, recipient first name, service/received/due/appeal
  date, billed/asked/share amount text or state word. Results sort by Next up, show "Search results: N", and a
  no-match state offers Clear search; clearing returns to the selected station. Pure `searchBills` in
  `src/domain/home.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): a shoebox or spreadsheet has no index, while patient-billing portals search
  across their own statements. CareLedger stays offline and private but lets a caregiver find a bill across all four
  stations without remembering where it sits in the 1,200-bill dataset.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements, explicit child deletes). `src/services` holds PDF share and file
export. `app/` holds the expo-router screens.

## Run and test

```sh
npm run ios -w @foundry/careledger
npm test -w @foundry/careledger
npm run typecheck -w @foundry/careledger
npx --no-install eslint apps/careledger
node scripts/check-pro-vertical-apps.mjs careledger
```

## Differences from existing apps

- Medication-checklist and elderly-routine apps are daily checklists by time of day. CareLedger is a paperwork ledger:
  its hierarchy is a stage strip over bills (not a day plan), its composition is a horizontal journey track (not
  time-of-day rows), its interaction advances a state with records (not tick-off), and its imagery is an envelope and a
  folded statement (not pills and a sun).
- ChangeSlip and CabQuote lead with a sum or a pinned total bar. CareLedger has no pinned total; its hero is a bill's
  position in a journey.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization. A human must also
review every health-related claim and privacy statement before any submission.

## Store screenshots

Build a Release simulator app with `EXPO_PUBLIC_DEMO_SEED=1`, load `store/demo-seed.sql` (fictional names) into the
app's `Documents/SQLite/careledger.db`, then launch with `-AppleLocale en_US -CareLedgerDemoStation 0..3` and optionally
`-CareLedgerDemoRoute bill/<id>|expenses|tasks`. Store builds (`scripts/store/local-build.sh`) unset the flag, so these
hooks do nothing there.
