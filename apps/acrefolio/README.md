# Acrefolio — Septic & Well Log

Promoted from research idea 101 (`apps/ideas/acre-folio`). A standalone Tini Apps product with its own
design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** keep the service history and next due dates for the systems behind a rural home — septic,
private well, propane, generator, sump pump, water softener.

## Product decisions (owner-approved 2026-12-04)

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.acrefolio`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No server, no RevenueCat.
- Free: one system, unlimited service history. Pro ($1.99/month, $19.99/year hypothesis): more systems,
  local reminders, CSV export, JSON backup/restore. Records stay readable and editable if Pro lapses.

## Design

Land-survey notebook: moss ink on field paper, serif headings (Georgia / serif), monospaced dates.
Each system is a dated service card with a status rail and a stamped status word
(OVERDUE / DUE SOON / ON TRACK / NO DATE), so status never relies on colour alone.
History is a vertical survey-line timeline. See `src/ui/palette.ts` (contrast is unit tested).

## Safety boundaries

Record keeper only. No water-safety, health, environmental or code-compliance advice; no suggested
intervals; due dates come only from the owner's interval or date. Money is integer minor units with
strict parsing. CSV export guards against spreadsheet formula injection. Backups are validated as a
whole (ids, links, bounds, version) before a confirmed, transactional replace.

## Run

```sh
npm install
npm run ios -w @foundry/acrefolio      # native build; expo-iap does not run in Expo Go
npm test -w @foundry/acrefolio
npm run typecheck -w @foundry/acrefolio
```

In-app purchases only return products on a build signed for the real bundle ID with products
configured in App Store Connect / Play Console (or a StoreKit configuration file in Xcode).

## Release status

See `STORE-LISTING-DRAFT.md` and `QA.md`. Store submission needs explicit owner sign-off.
