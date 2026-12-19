# IEPBinder

A three-tab binder for a parent or guardian of a child with an IEP, a 504 plan or private therapy: school meeting notes
with dated action items, an incident log, and a therapy reimbursement (superbill) tracker. Rank 9 of the life-admin
cohort (`docs/research/2026-12-05-life-admin-cohort.md`).

**Scope disclaimer.** IEPBinder keeps the user's own notes and does arithmetic on the amounts the user types. It is
**not** legal, educational, medical or insurance advice and never describes itself as such. It ships no statute
citations, rights explanations, claim-code lists, insurer data or plan rules, and it never submits a claim: "Mark
submitted" only records the date the user says they submitted it. There are no AI features and no accounts. The app
sends anonymous usage statistics (app opens, session length, feature counts) to our own server, never your notes;
Settings has an off switch (`docs/TELEMETRY.md`).

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$39/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few months
of store analytics.

## What is stored (on the device only)

A child's first name or initials (the helper text asks for nothing more; there is no student ID, diagnosis or insurance
field), meetings (date, type, attendee roles with optional names, notes), action items (text, owner role, due date,
status, dropped reason), incidents (date, time, what, where, reporter role, how the user found out, follow-up note,
status), claims (service date, provider and service in the user's words, charged and reimbursed amounts in integer minor
units, paid, submitted, outcome, follow-up and closing dates, closing reason), the chosen currency and the child shown.
Backups are plain JSON files the user controls. Record contents are never logged and leave the device only if the user shares a
PDF, CSV or backup.

## What is in it

- **Overview (cover sheet):** child switcher, three count blocks (Actions due, Claims open as money, Incidents this
  month), "Due next" action items with a check target, and Add, which offers Meeting, Incident or Claim.
  "Actions due" counts open items due within 7 days or already late (an interpretation of the brief; the overdue count
  is shown beside it). The Actions screen lists every open item, overdue first.
- **Meetings:** date, type (IEP, 504, Evaluation, Progress, Other), attendees by role with optional names, free-text
  notes, and action items with owner (Me, Teacher, Case manager, Therapist, Administrator, Other) and due date. Action
  machine: OPEN to DONE, or OPEN to DROPPED with a reason. Overdue means OPEN and due before today's local date.
- **Incidents:** date and time, what happened, where, reported by, how the user learned (call, email, note home, my
  child, other), follow-up switch and note. Machine: LOGGED to FOLLOW_UP to CLOSED (a logged incident may be closed
  directly).
- **Claims:** service date, provider, service, charged, paid-to-provider date, follow-up date. Machine: UNSUBMITTED to
  SUBMITTED to REIMBURSED, PARTLY or DENIED; DENIED or PARTLY to RESUBMITTED to an outcome; any open claim to CLOSED
  with a reason. The outcome follows from the total reimbursed so far: at or above the charge is REIMBURSED, more than
  before but below the charge is PARTLY, no more than before is DENIED. Outstanding is charged minus reimbursed, never
  below zero; an over-payment is shown as a note. "Claims open" sums outstanding over claims that are not REIMBURSED or
  CLOSED.
- **Share:** a one-page PDF of a meeting (attendees, notes, action items), a claims-table PDF for a service-date range
  with totals, one CSV of all three tabs (formula-injection safe), JSON backup and restore.
- **Children:** each has their own binder. Settings: children, currency (locked once claims exist), data actions,
  delete all (two confirmations), privacy and support links.

## Money and dates

Integer minor units everywhere; typed amounts are parsed strictly (no sign, at most two decimals, comma-decimal devices
accepted via `src/domain/decimalInput.ts`); display follows the device separator while storage, CSV and reports keep
".". Dates are ISO local dates; times are 24-hour `HH:MM`. No document numbers exist, so there are no number counters.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements; every transition is applied to the stored row inside the
transaction). `src/services` holds PDF share and file export. `app/` holds the expo-router screens; `src/ui/binder`
holds the tab column, page frame and pages.

## Run and test

```sh
npm run ios -w @foundry/iepbinder
npm test -w @foundry/iepbinder
npm run typecheck -w @foundry/iepbinder
npx --no-install eslint apps/iepbinder
node scripts/check-pro-vertical-apps.mjs iepbinder
```

Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1`; launch with `-IepbinderDemo on` and `-IepbinderDemoTab overview|meetings|incidents|claims`.

## Differences from existing apps

- ParentLog: IEPBinder is composed as a binder with leading-edge section tabs and horizontal page turns, not one
  timeline (composition); its Overview is a cover sheet of three counts, not a week strip (hierarchy); page titles and
  figures are serif (typography); imagery is tabs and punched ring holes, not a spine with nodes (imagery).
- CareLedger: a three-section binder for a child, not a stage journey for bills; claims are reimbursements the parent
  already paid out of pocket.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization. Because this is a
child and family record, a human must also review every claim and privacy statement before any store submission.
