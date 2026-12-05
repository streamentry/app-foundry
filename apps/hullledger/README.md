# HullLedger — Boat Maintenance

Promoted from research idea `hull-ledger` (`apps/ideas/hull-ledger`). A standalone Tini Apps product with its
own design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** record vessel service and equipment expiry dates — and keep the owner's own launch-prep list.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.hullledger`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No server, no RevenueCat.
- Free: one vessel, unlimited service items, logs, meter readings, equipment dates and launch-prep lines.
- Pro ($1.99/month, $19.99/year hypothesis): more vessels, local reminders (service due dates and expiry dates),
  CSV export, JSON backup/restore. Records stay readable and editable if Pro lapses.

## Data model (`src/domain/`)

| Record | Key rules |
| --- | --- |
| Vessel | name, type (powerboat / sailboat / PWC / pontoon / other), optional registration or hull ID as free text |
| Meter reading | date + engine hours as **integer tenths**; may not go backwards unless the owner confirms a meter reset |
| Service item | engine oil, impeller, gear oil, anodes, bottom paint, rigging, batteries, bilge pump, other; owner interval in months and/or engine hours |
| Service entry | date, optional engine hours, DIY / yard, cost in **integer minor units**, note |
| Equipment | flares, extinguisher, EPIRB/PLB battery and registration, life-jacket cartridge, first-aid kit, registration and insurance documents, other; owner-entered expiry date |
| Launch-prep line | owner's own text, order, ticked date; "new season" clears ticks after confirmation |

Due rules:

- A service item is due at **whichever comes first**: last service date + interval months (calendar
  months, clamped to month end), or last service hours + interval hours. Nothing is due before the first
  logged service — HullLedger never invents a starting point.
- Engine hours come from one timeline per vessel: standalone readings plus service entries that noted hours.
  A value lower than an earlier one is refused unless the owner confirms the meter was replaced or reset; a
  value higher than a later one is refused outright. After a reset the count continues from the last reading
  before it (no running time is assumed between the old meter's final reading and the new meter's first).
  The repository re-checks this inside the write transaction.
- Status words: OVERDUE (past either limit), DUE SOON (≤ 30 days or ≤ 10 h), AHEAD, NOT COUNTING.
  Equipment: EXPIRED, EXPIRING (≤ 60 days), BEFORE EXPIRY. Status is always text, never colour alone.
- Service and meter dates cannot be in the future.
- Reminders are date-based only (7 days before / on the day for service; 30 days before / on the day for
  expiry), capped at 60 pending. Hours limits can't be predicted in time and are not scheduled.
- Backups are validated as a whole before a confirmed, transactional replace: format, version, field types and
  bounds, duplicate ids, foreign keys, id reuse across readings/entries, and meter order per vessel.
- CSV export neutralises spreadsheet formulas (leading `= + - @ | %`, tab, CR).

## Design

Nautical chart and launch-prep ledger. Chart-buff paper, sea-blue ink, a shallow-water depth tint behind the
hour meter, chart magenta for overdue/expired. Futura (Android: condensed sans) for title-block lettering,
Avenir Next italic tabular figures (Android: medium sans italic) as "soundings" for hours, dates and money.
Signature pieces: a graduated latitude-scale rule under each title, double-ruled neatline panels, ledger rows
with dotted leaders running to the due figure, filled status tags, and a single compass rose on the home
screen. The vessel screen is a tinted hour-meter panel above three tabs: Service, Expiry dates, Launch prep.
Contrast for every text/surface pair in both themes is unit tested (`tests/palette.test.mjs`).

### Icons

Native symbols via `@foundry/icons`, drawn like chart marks: square, neatline-ruled `IconButton`s (2pt accent rule,
semibold 22pt) for Settings and Edit; accent-coloured symbols at 16-20pt beside caps kickers and section labels.
Anchors: `anchor` over the fleet title, `boat` on each vessel panel, vessel header and in the no-vessel empty state;
`wrench` for service items and the item header, `calendar` for expiry dates (empty state uses `shield`), `list` for
launch prep, `gauge` for the hour meter, `engine` for the no-service empty state. Status tags carry a symbol in the
`onStatus` colour (`overdue`, `soon`, `ok`, `info`) beside the status word; ledger and vessel rows end in a muted
`chevronRight`. Buttons are an icon plus one to three words; full meaning lives in the accessibility label. Empty
states are a dashed panel with a depth-tinted disc, one line and the primary action.

## Safety boundaries

Record keeper only. Not a safety certification, inspection or regulatory compliance tool. Never describes a
boat or equipment as safe, approved, compliant or seaworthy. No suggested intervals or expiry dates; starter
launch-prep lines are labelled as generic, editable prompts on the owner's own list.

## Run

The workspace is not yet in `package-lock.json`; the owner runs the root install once and reviews the lockfile diff.

```sh
npm run ios -w @foundry/hullledger          # native build; expo-iap does not run in Expo Go
npm test -w @foundry/hullledger
npm run typecheck -w @foundry/hullledger
```

In-app purchases only return products on a build signed for the real bundle ID with products configured in
App Store Connect / Play Console (or a StoreKit configuration file in Xcode).

## Known limits

- One hour meter per vessel. Twin-engine boats should log the meter they service by.
- Engine-hour intervals need hours noted at the last service.
- No sync between devices; move with backup/restore.

## Release status

See `STORE-LISTING-DRAFT.md` and `QA.md`. Store submission needs explicit owner sign-off.
