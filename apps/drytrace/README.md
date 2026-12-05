# DryTrace — water-damage moisture map and daily drying log

Part of the pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`). A standalone Tini Apps
product with its own design brief (`DESIGN.md`), data model and store identity.

**Job:** a restoration technician returns to a loss site every day, reads a meter at the same marked points,
and needs to show drying progress. DryTrace records those points and readings, shows each point's curve against
its dry goal, counts equipment days, and exports a drying log (PDF and CSV).

**Scope disclaimer:** DryTrace records what the user types and does arithmetic on it. It does not measure moisture,
choose drying goals, grade a loss or judge a structure. It is not an inspection, standards, insurance or
compliance document and makes no such claim. Category and class labels are free text the user chooses. The
starter chips are editable suggestions, not a rule. No licensed standards text or tables ship in the app.

## Launch and price

Launches **free**: no billing library, no gate, no purchase screen (`AGENTS.md`, free-first policy). The cohort
target price of $49.99 a month is an **unvalidated hypothesis** for a human to test after a few months of store
analytics. Nothing in the app depends on it.

## Domain rules (`src/domain/`)

- Readings and goals are **integer tenths** in the point's own meter mode (%MC, REL or user text). Modes are never
  compared across points. Strict parser: digits with at most one decimal place, 0 to 9999.9.
- One reading per point per day. Saving a different value for a day that already has one **edits** it: the first
  value is kept (`originalTenths`) and the edit is timestamped (`editedAt`). Nothing is overwritten silently.
- Point status, always written in words:
  - NO GOAL SET when the goal is empty.
  - AT GOAL when the latest reading (any day) is at or below the goal. Dry points are often dropped from daily
    reading, so an earlier at-goal reading still counts.
  - DRYING when above goal and read today. NOT READ TODAY otherwise.
- Drying day: the first reading date is day 1. Days since loss are counted from the loss date.
- Equipment days are inclusive: `(removed − placed) + 1`, or `(today − placed) + 1` while the unit is on site.
  The formula with its substituted values is shown on screen and in the PDF.
- Closing: allowed directly when every point is at goal; otherwise the user confirms "close early" and the log
  records that the job closed with points above goal. A job can be reopened.
- CSV cells starting with `= + - @ tab CR` get a leading apostrophe. PDF HTML escapes every interpolated string.
- Backup: whole-collection validation (shapes, bounds, unique ids, job/room/point links, one reading per point
  per day) before any write. Restore replaces everything after the user confirms.

## Screens

Jobs (home) · Job (rooms, points, equipment, drying log) · Today's readings (modal, steps through every point) ·
Moisture point (history, goal) · forms for job, room, point, reading and equipment · Settings (reminder, exports,
backup, restore, delete all, privacy, support).

## Run and test

```sh
npm run typecheck -w @foundry/drytrace
npm test -w @foundry/drytrace
npx --no-install eslint apps/drytrace
node scripts/check-pro-vertical-apps.mjs drytrace
cd apps/drytrace && npx --no-install expo start      # or: npm run ios / npm run android
```

Device QA is a separate gate: see `QA.md`. This is an engineering candidate, not a release candidate
(`docs/RELEASE.md`).
