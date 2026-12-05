# ColdHold — kitchen temperature checks

**Job:** show today's board of fridges, freezers and hot-holding units, record a temperature in two taps, make an
out-of-range reading impossible to save without a corrective action, and keep a clean day-by-day log that exports.

**Target user:** owners, managers and shift leads of small restaurants, cafés and food trucks. **Current alternative:** a
clipboard sheet on the walk-in door. Full brief: `DESIGN.md`.

## Scope disclaimer

ColdHold records what the user enters and compares it with limits the user sets. It is **not** a food-safety,
HACCP, health-code or inspection tool and makes no compliance claim. The suggestion chips ("41°F / 5°C max for cold
holding", "135°F / 57°C min for hot holding") are common reference values offered as editable starting points,
labelled "confirm with your local food code". It reads no sensors and promises no IoT integration. No local code text
or tables are embedded.

## Launch and price

- Launches **free** with no purchases, per the free-first policy in `AGENTS.md`. No billing library, no gate, no paywall.
- Target price hypothesis for a human to test after months of store analytics: **$29.99/month**. This is an
  **unvalidated** hypothesis; listing prices are not evidence of revenue.

## Data model (`src/domain/`)

- **Temperatures** are integer tenths of °C everywhere (`temperature.ts`). Fahrenheit is display and entry only:
  `tenthsF = round((tenthsC × 9 + 1600) / 5)` and `tenthsC = round((tenthsF − 320) × 5 / 9)`, rounded to the nearest
  tenth with halves away from zero (neither direction can produce an exact half). Limits are compared in stored
  tenths of °C, so the precision of a limit and a reading is 0.1 °C (0.18 °F). A reading exactly on a limit is in range.
- **Unit** (`units.ts`): name, Cold or Hot, optional minimum and/or maximum (inclusive), check interval in whole hours
  (1 to 24). A unit with no limits shows SET LIMITS and cannot record.
- **Reading** (`readings.ts`): append-only; stores the band that applied when it was taken, so changing limits later does
  not re-classify history. `buildReading` and `makeReading` refuse an out-of-range reading with no corrective action
  (the same rule is re-checked when reading rows back from storage and when restoring a backup).
  Readings cannot be edited or deleted one by one; a later reading with a note supersedes a mistake.
- **Board** (`board.ts`): status is OUT OF RANGE (last reading outside its band), DUE NOW (never read, or last reading +
  interval has passed), SET LIMITS, or OK. Sort: out of range, due now, set limits, OK; Cold before Hot; then by name.
  The board recomputes on app focus and every minute while the app is open.
- **Recheck**: if the last reading was out of range, the next saved reading is linked as its recheck. "Recheck in 30
  min" schedules one local notification (`expo-notifications`) and asks for permission only at that moment. If
  permission is denied the app keeps working.
- **Checklist** (`checklist.ts`): opening and closing tasks the user defines (editable generic starter headings are
  optional), ticked with initials and time, unticked again every local date.
- **Corrective actions** (`corrective.ts`): an editable list seeded with generic starters. Readings store the label they
  were saved with.
- **Export**: CSV (`csv.ts`) with formula-injection protection for text cells (leading `= + - @ tab CR` are prefixed
  with `'`; numeric temperature cells are produced from integers and stay numeric), plain-text range summary, and a
  JSON backup validated as a whole (shapes, bounds, ids, links, recheck chains, corrective-action rule) before a
  confirmed transactional restore.

## Design

Ice and ember: cold blue and hot ember, a split-bulb mark, a thermometer band on every row, very large tabular
digits on the keypad. Semantic light and dark palettes with WCAG AA contrast unit-tested (`tests/palette.test.mjs`).

## Run and test

```sh
npm run ios -w @foundry/coldhold        # native build; notifications need a development build
npm test -w @foundry/coldhold           # domain and palette tests (Node, no device)
npm run typecheck -w @foundry/coldhold
npx eslint apps/coldhold
```

## Release status

Engineering candidate. Not device-tested; `QA.md` is the manual script. `docs/RELEASE.md` still requires signed builds,
physical-device QA, measured performance budgets, independent review, store records and explicit human authorization.
PNG icons are generated from `assets/icon.svg` and `assets/icon-adaptive-foreground.svg`.
