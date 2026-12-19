# ParentLog

A private, single-phone log for parents who share care of a child: handovers with times, incidents written as short
facts, shared expenses with a running balance, and a dated PDF. Rank 8 of the life-admin cohort
(`docs/research/2026-12-05-life-admin-cohort.md`). Design thesis: the quiet timeline (`DESIGN.md`).

**Scope disclaimer.** ParentLog is a personal record that the user writes. It is not tamper-proof, does not verify
anything, gives no legal advice and makes no claim about how any record may be used. It has no messaging, no second
account, no AI tone rewriting, no custody calculations and no cloud. Shares and amounts are numbers the user enters;
there is no default split.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$29/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few
months of store analytics.

## What is stored (and nothing else)

On the phone only, in SQLite: the label for the other parent, children's first names or initials, grace minutes, a
saved split percent, currency, and entries. An entry holds its type, times, the UTC offset when it happened, optional
children names, the typed text, an outcome or amount and share, its revisions and a withdrawal reason if any. No
addresses, schools, photos, birth dates or contact details are asked for. No accounts, no third-party
analytics and no logging of record contents. Entries leave the phone only when the user shares a PDF, CSV or backup. The
app sends anonymous usage statistics (app opens, session length, feature counts) to our own server; Settings has an off
switch (`docs/TELEMETRY.md`).

## What is in it

- Home: a week strip of seven 44pt circles (a symbol per day's worst handover, tap to show one day), the shared-expense
  balance at 28pt tabular, a muted 30-day handover line (symbol, count and word per outcome; tap shows late and
  missed), filter chips (All, Late, Incidents, Expenses) and a vertical day-spine timeline, newest
  first. One pinned action: Log.
- Log (bottom sheet): Handover, Incident, Expense, Note.
- Handover: scheduled time, actual time (default now), place, children, result (Happened, Missed, Cancelled with who).
  Late minutes = max(0, actual - scheduled) in whole minutes, seconds ignored. Outcome ON_TIME, LATE, MISSED or
  CANCELLED_AHEAD. A live preview shows how it will read. Grace is a setting that is 0 until set, and an entry records
  the grace it was made with. A new handover starts with the place, children and scheduled clock time of the last
  handover ("From your last handover"); actual time and result are never carried over.
- Incident: time, category, up to 500 characters ("Facts: who, what, when"), children, follow-up.
- Expense: date, category, amount in cents, who paid, the other parent's share in percent (stored as basis points),
  description. Other parent's share = round-half-up(amount x bp / 10,000), once per expense; your share is the rest.
- Reimbursement machine: OWED to REQUESTED to SETTLED, or REQUESTED to DISPUTED to SETTLED or WAIVED. Each step asks
  first and is recorded as a revision. SETTLED and WAIVED lock amount, payer and split. Balance = shares owed to you
  minus shares you owe, unsettled and not withdrawn only; disputed amounts are shown separately.
- Revisions: editing records each changed field (was and now) as a new revision; the original and creation time stay.
  Nothing is overwritten and no-op edits write nothing. Withdrawing an entry needs a reason, keeps it in the log and in
  reports, and removes it from totals. Only delete-all removes records.
- Forms: leaving with unsaved changes asks "Discard changes?"; after Save, screen readers hear what was recorded
  ("Handover saved, 12 min late").
- Exports (CSV, backup, raw copy, PDF) are written to the app cache only to open the share sheet and are deleted right after; Delete all also clears any left over in the cache.
- Share: a dated PDF for a range (entries in time order, revision marks, withdrawn reasons, expense table and balance,
  footer "Created by the user in ParentLog on <date>. Not verified by any third party."), and a CSV of all entries
  (formula-injection safe). Times show the local time recorded with each entry.
- Settings: other parent label, children, grace, split, currency (fixed once expenses exist), JSON backup and restore
  (whole collection validated, size capped, nothing merged), CSV, delete all (confirmed twice), privacy and support.

## Money rules

Integer cents, shares in basis points, minutes as integers. Round half-up once per expense through BigInt. The entry
number counter only goes up; restore keeps max(current, backup).

## Structure

`src/domain` is pure and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL, foreign
keys, `user_version`, parameterized statements; edits and status steps are checked against the stored row inside the
transaction). `src/services` holds PDF share and file export. `app/` holds the expo-router screens.

## Run and test

```sh
npm run ios -w @foundry/parentlog
npm test -w @foundry/parentlog
npm run typecheck -w @foundry/parentlog
npx --no-install eslint apps/parentlog
node scripts/check-pro-vertical-apps.mjs parentlog
```

## Not built yet (known gaps against DESIGN.md)

- **App lock** (device biometrics or passcode via `expo-local-authentication`) is not built: the package is not a
  dependency of this app and no dependency was added. It needs a human decision, the Face ID usage string and the
  package; the privacy page does not mention it.
- A dedicated `handover` icon is not in `@foundry/icons`; the closest existing `swap` is used.
- Competitor captures and design review evidence are TODO (human).

## Differences from existing apps

- vs the baby feeding log: hierarchy leads with a week handover strip and a balance, not a feed timer; composition is
  one spine timeline of borderless text blocks, not session cards; interaction is revision history and withdraw, not
  edit in place; typography uses calm muted tabular times and no large counters.
- vs CareLedger: a timeline of dated events, not a stage journey of paperwork.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization.
