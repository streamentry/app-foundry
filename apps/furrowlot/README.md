# Furrowlot — farm harvest log

Launch-factory experiment, 2026-12-24. Queue entry Q26-A06, rank 23. **Unfinished, never run on a device, not submitted, demand not validated.** The name is a working name and has not been cleared.

Free, offline, no account. Brief: [BRIEF.md](BRIEF.md). Design: [DESIGN.md](DESIGN.md). What was and was not checked: [QA.md](QA.md). Store state: [publishing_status.json](publishing_status.json).

**Job:** at the wash table, record what each crate weighed and which bed it came from; later, say which beds a lot came from and where each part of it went.

- **Weights** are whole grams (`src/domain/weight.ts`). Net = what the scale shows − containers × the container's empty weight, never below zero. Each crate keeps the container weight it was weighed with.
- **Lots** (`src/domain/lots.ts`): one crop and one harvest day. The code on the crate is the crop code and month-day (`CAR-0715`); the year is part of the key in the data, shown on screen for other years and always in exported files.
- **Farm rules** (`src/domain/farm.ts`): a lot cannot send more than it holds; a crate cannot be removed or lightened below what its lot has sent; a crop keeps its code once crates carry it; anything in a record is retired, not deleted.
- **Field and season** (`src/domain/yield.ts`, `season.ts`): weight per metre of bed, strips to scale, totals by crop and by kind of destination, share culled.
- **Notes** (`src/domain/nudges.ts`, `habits.ts`): local notifications about a lot left waiting, a bed past its own usual gap, and last week's weight. Pure planning, tested.
- **Storage** (`src/domain/ledger.ts`): `expo-sqlite/kv-store`. The lists are one part and each month of crates and sent entries is another, so saving a crate rewrites one month. An index names the parts; writing it is the commit. Unreadable data blocks writing and is kept. Settings: `furrowlot.settings.v1`.
- **Backup and export** (`src/domain/backup.ts`, `csv.ts`): a restore validates the whole file, every reference and every lot before anything changes. CSV cells cannot run as formulas.
- **Usage statistics:** `@foundry/telemetry`, on until turned off in Settings. Events: `feature_used` with `crate_weighed`, `lot_sent`, `csv_sheet_made` (counted when a sheet is made and the share sheet opens). Never content.

## Run

From the repository root, after the workspace install, use the `test`, `typecheck` and `start` scripts of the `@foundry/furrowlot` workspace.

Screenshots use sample data: start with `EXPO_PUBLIC_DEMO_SEED=1`. Nothing is read, written or scheduled in that mode.

## Not claimed

Furrowlot is a grower's own notebook. It is not a certified traceability, food-safety or organic record system. English only.
