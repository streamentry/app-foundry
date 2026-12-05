# RigAtlas — RV Maintenance

Promoted from research idea `apps/ideas/rig-atlas` (subscription cohort). A standalone Tini Apps product with
its own design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** record RV component services, meter readings and the owner's own manual references, and show which
component comes due first — by date, distance or hours, whichever comes first.

## Product decisions (draft, needs owner approval)

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.rigatlas`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No server, no RevenueCat.
- Free: one rig, unlimited components, service logs, meter readings and checklists.
  Pro ($1.99/month, $19.99/year hypothesis): more rigs, local reminders, CSV export, JSON backup/restore.
  Records stay readable and editable if Pro lapses; only adding rigs beyond one is gated.

## Model

- **Rig** — class A/B/C motorhome, travel trailer, fifth wheel, camper van or truck camper. The owner picks
  miles or kilometres per rig; the unit locks once odometer readings or distance intervals exist.
- **Component** — generator, roof & seals, tires, brakes, house batteries, water heater, slide-outs, chassis oil,
  LP system, A/C or other, with optional intervals in months, distance and hours (generator or engine hour meter)
  and a free-text "where this schedule comes from" reference.
- **Service entry** — date, odometer and hours at service, shop/DIY, cost (integer minor units, strict parsing),
  manual/page reference, note.
- **Meter reading** — odometer, generator hours or engine hours on a date, whole numbers. Meters only count up: a
  value lower than an earlier one (or higher than a later one), including readings taken at service, needs
  explicit confirmation.
- **Seasonal checklist** — de-winterize / winterize lists the owner writes. Optional starter items are added only
  when the owner taps "Add editable starter items", and are labelled "Your checklist", not a procedure.

## Due rules (`src/domain/due.ts`)

Each interval counts from the component's most recent service. Date: calendar months with end-of-month clamping,
due soon within 30 days. Distance/hours: due at last-service reading + interval against the current meter
(latest-dated observation from readings and service entries), due soon with ≤10% of the interval left.
The component's status is the most urgent interval; ties go to the one with the smallest fraction remaining.
Reminders (Pro) cover date intervals only — mileage and hours cannot be scheduled in advance.

## Design

Road atlas. Yellowed atlas-paper canvas, navy map ink, pale-blue map grid, route-map blue for actions and
highway-sign green / amber / route red for status. Each rig is an atlas **page** (P1, P2…) with a framed map
header that has grid-column letters along its edge. Components form the page **index**: grid reference (A1, B1…),
a rounded map-legend route tag with a short code (GEN, ROOF, TIRE…), the first-due line and a road-sign status
plate in words (OVERDUE / DUE SOON / NOT DUE / UNSCHEDULED). Meters are **odometer drum** cards.
Type: Futura / sans-serif-condensed display, Avenir Next / sans-serif body, Menlo / monospace figures.
Primary interactions: "Log a service" (footer) and tapping a meter card to update it.
Palette contrast is unit tested (`tests/palette.test.mjs`).

### Icons

- **Domain anchors.** `truck` marks the atlas header and empty state (solid accent tile with an on-accent symbol). Meters use `gauge` (odometer), `bolt` (generator hours), `engine` (engine hours) (`METER_ICON`). Components map to `bolt`, `home` (roof), `gauge` (tires), `wrench`, `drop`, `swap`, `engine`, `flame`, `thermometer` (`COMPONENT_ICON` in `src/ui/theme.ts`) and show beside the route shield in the index kicker and in the component header tile.
- **Status.** Road-sign plates pair colour, symbol and word: overdue `overdue`, soon `soon`, not due `ok`, unscheduled `calendar` (`STATUS_ICON`).
- **Controls.** Settings, Edit, Add component, Clear ticks, Remove and Dismiss are 48pt `IconButton`s with 12pt corners and a 2pt border in the action colour. Footer buttons carry a leading symbol (add, addCircle, wrench, save, delete). Checklist ticks are a `save` checkmark in a filled box.
- **Rows.** Index rows, season cards and service log rows end with `chevronRight`. Season cards lead with `thermometer` (winterize) or `sun` (de-winterize). Meter cards show an `edit` mark in place of the word "Update".
- **Weight and colour.** Semibold at 13-22pt in controls, plates and kickers; regular for large symbols (header tile, empty states). Colour roles are `accent` for marks, `ink` or `muted` for chrome, `overdue` for destructive and error.
- **Pro.** Perks lead with `truck`, `bell`, `exportTable`, `backup`; the annual button uses `pro`.

## Safety boundaries

Record keeper only. No manufacturer-approved schedules, no suggested intervals, no reading or extraction from
manuals, no roadworthiness or safety certification. CSV export guards against spreadsheet formula injection.
Backups are validated as a whole (fields, ids, foreign keys, duplicates, bounds, version) before a confirmed,
transactional replace.

## Run

From the repo root (after installing workspace dependencies):

```sh
npm run ios -w @foundry/rigatlas      # native build; expo-iap does not run in Expo Go
npm test -w @foundry/rigatlas
npm run typecheck -w @foundry/rigatlas
```

## Release status

See `STORE-LISTING-DRAFT.md` and `QA.md`. Not device-tested. Store submission needs explicit owner sign-off.
