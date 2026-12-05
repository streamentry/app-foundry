# HoistLog — Elevator Route Log

Draft name (internal codename; originality and store-name availability need human clearance).

**Job:** show an elevator mechanic this month's route by building: which units have overdue or due tasks,
which findings are still open, and let them log a visit with completed tasks and new findings in under a minute.

**Target price: $49.99/month is an unvalidated hypothesis** (see `docs/research/2026-12-05-pro-vertical-cohort.md`).
Store listings show list prices, not subscriber counts. Per the free-first policy in `AGENTS.md` the app
**launches free**: no billing library, no paywall, no subscription copy. A human may test pricing later using the
stores' own analytics.

## Scope disclaimer

HoistLog records what the user enters and does date arithmetic. It is **not** an inspection, code-compliance,
certification or safety tool. It ships no code text. Task names and intervals are generic, editable starting
points ("confirm against your jurisdiction and MCP"); "red-tagged / out of service" is a flag the user types
about a finding, not a determination. Access notes are plain text and the app advises against storing door or
lockbox codes.

## Data model (`src/domain/`)

- **Building**: name, address, access notes. **Unit**: designation, type (traction, hydraulic, MRL, freight, LULA,
  escalator, other), registry number, capacity and floors as free text.
- **Task** (per unit): name, interval in whole months (1 to 120), last-done date (or none).
  Next due = last done + interval months, clamped to month end (`addMonths`).
  Status: OVERDUE (due before today), DUE THIS MONTH (due today or later this calendar month), OK, NO DATE.
- **Task template**: user-editable name and interval. Six generic starters are seeded as ordinary rows.
- **Visit**: building, unit, date (not in the future), call-back flag, notes, completed tasks. Saving a visit moves
  each completed task's last-done date forward (never backward) in one transaction. Deleting a visit does not
  change task dates.
- **Finding**: description, priority (Low / Medium / High), red-tag flag, opened date, optional visit link. Closing
  needs a date (not before opened) and a resolution. Closed findings stay in history.
- Route order: most overdue tasks, then most due this month, then most open findings, then name.
- Monthly summary: a local notification on the 1st at 09:00 for the next 12 months, counting tasks due or overdue by
  month end and open findings from the records when the app was last opened.

Backups (`hoistlog-backup`, version 1) are validated as a whole before any write: shapes, bounds, duplicate ids,
every foreign key, unit/building ownership of visits and findings, completed-task ownership, closed-finding rules.
CSV exports (visit log, task status, findings) guard against formula injection. Delete all asks twice and resets
templates to the starter list.

## Design

*The hoistway stack*: each unit is a vertical shaft of 44pt task cells, 88pt wide, side by side; every cell shows
a task code and a status word. Large system text switches to a list. Machine-room green and brass palette,
condensed heavy caps for unit IDs. See `DESIGN.md`.

## Run and test

```sh
npm run ios -w @foundry/hoistlog        # native build (expo-notifications needs a dev build)
npm test -w @foundry/hoistlog           # domain and palette contrast tests
npm run typecheck -w @foundry/hoistlog
npx eslint apps/hoistlog
node scripts/check-pro-vertical-apps.mjs hoistlog
```

## Release status

Engineering candidate, not a release candidate. PNG icons are generated from `assets/*.svg`. Signed builds, physical
device QA (`QA.md`), measured performance budgets, independent review and explicit human authorization are still
required (`docs/RELEASE.md`).
