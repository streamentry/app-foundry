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

### Icons

- **Domain anchors.** `home` marks the parcel log header and the septic system. System kinds map septic `home`, well/sump/softener `drop`, propane `flame`, generator `bolt`, other `wrench` (`SYSTEM_ICON` in `src/ui/theme.ts`). The detail header shows the kind symbol in a square, ruled tile. Empty states use `drop` (no systems) and `wrench` (no services) in a tinted circle with one short line.
- **Status.** Stamps pair colour, symbol and word: overdue `overdue`, soon `soon`, on track `ok`, no date `calendar` (`STATUS_ICON`).
- **Controls.** Settings, Edit, Clear and Dismiss are 48pt square `IconButton`s with 4pt corners, `paper` fill and a `rule` border. Footer buttons carry a leading symbol (add, addCircle, save, delete); delete uses the danger colour. Back uses `chevronLeft` only on the missing-record fallback; native back otherwise.
- **Rows.** Service cards and history rows end with a `chevronRight`; card kickers get a small kind symbol in the accent colour.
- **Weight and colour.** Semibold at 13-20pt inside buttons, stamps and kickers; light or regular for large decorative symbols (empty states, header tile). Colour roles are `accent` for domain marks, `ink` or `muted` for chrome, `overdue` for destructive and error, never a colour used only for an icon.
- **Pro.** Perks lead with `home`, `bell`, `exportTable`, `backup`; the annual button uses `pro`.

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
