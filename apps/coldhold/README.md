# ColdHold — kitchen temperature checks

**Job:** walk past every fridge, freezer and hot-holding unit in one round, record each temperature in two taps, make an
out-of-range reading impossible to save without a corrective action, and keep a day-by-day log that prints as a PDF.

**Target user:** owners, managers and shift leads of small restaurants, cafés and food trucks. **Current alternative:** a
clipboard sheet on the walk-in door. Full brief: `DESIGN.md`.

## Scope disclaimer

ColdHold records what the user enters and compares it with limits the user sets. It is **not** a food-safety,
HACCP, health-code or inspection tool and makes no compliance claim. The first-run setup and the unit form fill in common
reference values (41 °F / 5 °C at most for a fridge, 0 °F / −18 °C at most for a freezer, 135 °F / 57 °C at least for hot
holding). They are shown next to the unit before it is added, labelled "Common reference. Confirm with your local food
code", and can be changed at any time. It reads no sensors and promises no IoT integration. No local code text
or tables are embedded.

## Launch and price

- Launches **free** with no purchases, per the free-first policy in `AGENTS.md`. No billing library, no gate, no paywall.
- Target price hypothesis for a human to test after months of store analytics: **$29.99/month**. This is an
  **unvalidated** hypothesis; listing prices are not evidence of revenue.

## What is counted

Besides app opens and sessions, ColdHold counts five steps of a first visit as `feature_used` (`src/usage.ts`):
`unit_added`, `reading_saved`, `round_done`, `log_shared` and `reminders_on`. A count is a constant name and nothing
about the kitchen, and the Settings switch turns it off with the rest. Read where a first visit stops with the
telemetry connector: `app_funnel` from `first_open` to `feature_used:unit_added`, `feature_used:reading_saved` and on.
A build made before this count sends none of them.

## Data model (`src/domain/`)

- **Temperatures** are stored in tenths of °C (`temperature.ts`). What is typed in °C is a whole number of tenths; what
  is typed in °F keeps one more decimal (40 °F is 44.4), because a tenth of a °F is finer than a tenth of a °C. So every
  value is shown again exactly as typed, and 0.1 °F outside a limit is outside. A reading exactly on a limit is in range.
  Conversions work in whole hundredths and round once, halves away from zero.
- **Upgrade from 1.0.0** (`db.ts`): that version stored °F limits as whole tenths of °C, so 40 °F read "39.9°F". On the
  first start, and after restoring a backup of that version, a limit gets its exact value back when a whole °F explains it. Saved
  readings are never changed. Such a backup does not say its scale: whichever of °C and °F makes more of its limits whole
  degrees wins, and the device's scale decides a tie. Saving a unit keeps every limit whose text was not edited.
- **Queries** are bounded by the unit or the date range and use an index; `tests/database.test.mjs` checks this on real SQLite,
  because a year of twelve units is about 26,000 readings.
- **Unit** (`units.ts`): name, Cold or Hot, optional minimum and/or maximum (inclusive), check interval in whole hours
  (1 to 24). A unit with no limits shows Set limits and cannot record. `presets.ts` holds the three
  types, their reference limits and the first-run counts.
- **Reading** (`readings.ts`): append-only; stores the band that applied when it was taken, so changing limits later does
  not re-classify history. `buildReading` and `makeReading` refuse an out-of-range reading with no corrective action
  (the same rule is re-checked when reading rows back from storage and when restoring a backup).
  Readings cannot be edited or deleted one by one; a later reading with a note supersedes a mistake.
- **Board** (`board.ts`): status is Out of range (last reading outside its band), Due now (never read, or last reading +
  interval has passed), Set limits, or OK. Sort: out of range, due now, set limits, OK; Cold before Hot; then by name.
  The board recomputes on app focus and every minute while the app is open.
- **Round** (`round.ts`): a fixed queue of unit ids. Out-of-range units come first, then due ones; with nothing due, a
  round covers every unit. Skipping a unit records nothing.
- **Trend** (`trend.ts`): one unit over 24 hours, 7 days or 30 days: chart points with its limits, lowest, average,
  highest, and how far the last five readings moved towards a limit.
- **Recheck**: if the last reading was out of range, the next saved reading is linked as its recheck. "Remind in 30 min"
  schedules one local notification and asks for permission only at that moment. If permission is denied the app says so
  and keeps working.
- **Reminders** (`reminderSettings.ts`, `reminderPlan.ts`): all off until turned on. "Checks due" fires once when units
  are due, inside the kitchen's opening hours. "Follow-ups" and "Weekly summary" come at most every two days and stop
  after three without a new reading. The plan is a pure function of the records, clock and settings.
- **Checklist** (`checklist.ts`): opening and closing tasks the user defines (editable generic starter headings are
  optional), ticked with initials and time, unticked again every local date.
- **Corrective actions** (`corrective.ts`): an editable list seeded with generic starters. Readings store the label they
  were saved with.
- **Report** (`report.ts`): the PDF as HTML, printed by the system: totals, one section per day, actions and rechecks
  under their reading, a line to sign, and a note that it is not an official record. Letter in the US, A4 elsewhere.
- **Export**: CSV (`csv.ts`) with formula-injection protection for text cells (leading `= + - @ tab CR` are prefixed
  with `'`; numeric temperature cells are produced from integers and stay numeric; new columns go at the end), plain-text range summary, and a
  JSON backup validated as a whole (shapes, bounds, ids, links, recheck chains, corrective-action rule) before a
  confirmed transactional restore.

## Languages

71 languages. `src/i18n/en.ts` is the source; `src/i18n/locales/<tag>.json` holds one language each and is loaded only
when it is used. The app follows the device, or the choice in Settings > Language. `@foundry/i18n` has the plural rules and the
contract that `tests/i18n.test.mjs` runs for every language: every key, every plural form, every placeholder. Arabic, Hebrew,
Persian and Urdu run right to left; temperatures and the keypad stay left to right.

To add a string: put it in `en.ts`, add it to every file in `locales/`, run the tests.

## Design

Ice and ember: cold blue and hot ember, a split-bulb mark, a thermometer band on every row, very large tabular
digits on the keypad. Semantic light and dark palettes with WCAG AA contrast unit-tested (`tests/palette.test.mjs`).

## Run and test

```sh
npm run ios -w @foundry/coldhold        # native build; notifications need a development build
npm test -w @foundry/coldhold           # domain, language and palette tests (Node, no device)
maestro test apps/coldhold/.maestro     # screen flows on a booted simulator or emulator with the app installed
npm run typecheck -w @foundry/coldhold
npx eslint apps/coldhold
```

## Release status

1.0.0 is live on the App Store (13 December 2026). 1.1.0 (5) is described in
[the run log](../../docs/app-improve-runs/20261223-1420-coldhold.md); `QA.md` lists what was run for it and what was not.
PNG icons are generated from `assets/icon.svg` and `assets/icon-adaptive-foreground.svg`.
