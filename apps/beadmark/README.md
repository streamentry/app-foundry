# BeadMark — Weld Inspection Log

Part of the Pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`). A standalone Tini Apps
product with its own design brief (`DESIGN.md`), data model and offline storage.

**Job:** log weld visual inspection tickets joint by joint, and show which welders are still inside their
process continuity window, worked out from the tickets themselves.

## Scope disclaimer

BeadMark is a personal record keeper. It does date arithmetic on what the user enters. It contains no code or
standard text, applies no acceptance criteria, does not decide whether a weld or welder is acceptable or
qualified, and is not a certification record. The continuity window is a number of days the user sets; the
default of 180 is an editable starting value, not a rule.

## Launch and price

Free first (`AGENTS.md`, from 2026-12-05): no billing library, gate, paywall or subscription copy. The target
price hypothesis is **$39.99/month**, **unvalidated**: store listings show list prices, not subscriber counts. A
human decides after a few months of App Store Connect and Play Console analytics.

## Behaviour

- **Continuity** (`src/domain/continuity.ts`): per welder and qualified process, last use is the latest counted
  ticket date, or the qualified-on date when there are no tickets (literal reading of the brief: a ticket dated
  before the qualified-on date still counts). Lapse date = last use + window days, the last day inside the
  window. Status is OK, DUE SOON (`daysLeft <= lead days`) or LAPSED (`daysLeft < 0`). ACCEPT and REJECT both
  count as use.
- **Tickets are immutable.** Storage is insert-only; there is no edit or delete of a single ticket. A
  correction is a new ticket whose `correctsId` names the original. A corrected original is kept, marked
  "replaced by a correction", and is left out of continuity and accept/reject rates. A ticket can be corrected
  once. Welders and projects that have tickets cannot be deleted; delete-all clears everything.
- **Defect types** are an editable list (starter: porosity, undercut, crack, incomplete fusion, overlap,
  spatter, profile, other). A ticket stores the label as it was when logged. Renaming is done by adding a new
  type and removing the old one.
- **Reminders** (`expo-notifications`, local only): one `lead` days before a window ends and one on its last
  day, scheduled at 08:00 local time, max 48 pending. Permission is requested only when the user turns the
  switch on; the app works if denied.
- **Export/backup:** user-initiated CSV (formula-injection safe), JSON backup, and restore with whole-file
  validation (shapes, bounds, duplicate stamps, foreign keys, corrections, settings), a 25 MiB cap and
  confirmation. Delete all data is confirmed twice.

## Recent UX improvement (2026-12-16)

- Home **Lapsed**, **Due soon** and **OK** count readouts are now filters: tapping one keeps only matching process
  chips and welders with a match, recomputes row status, marks the readout SHOWING/selected, and tapping again (or
  another count) changes the filter. Global counts stay visible; zero-count filters are disabled. Pure
  `filterContinuityBoard` in `src/domain/continuity.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): paper weld maps and spreadsheets have no derived continuity view, while
  enterprise weld logs require manual status review. BeadMark keeps continuity derived from immutable tickets and
  now isolates lapsed/due-soon processes in one tap across the 60-welder dataset.

## Layout

- `src/domain/*` pure logic (no React Native or Expo imports): dates, records and validation, continuity,
  draft/ticket building, reminder plan, CSV, backup.
- `src/data/repository.ts` expo-sqlite (WAL, foreign keys, `user_version`, parameterised SQL).
- `src/state/AppState.tsx`, `src/services/{files,reminders}.ts`, `src/ui/*`, `app/*` (expo-router).

## Run and test

```sh
npm test -w @foundry/beadmark            # domain + palette contrast
npm run typecheck -w @foundry/beadmark
npx eslint apps/beadmark
cd apps/beadmark && npx expo start       # or expo run:ios / run:android
```

Engineering candidate only: signed builds, physical device QA (`QA.md`), measured performance budgets
(`DESIGN.md`), independent review and human authorization are still required (`docs/RELEASE.md`). Icon PNGs are
rendered from `assets/*.svg` by a later step.
