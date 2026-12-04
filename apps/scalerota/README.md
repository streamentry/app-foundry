# ScaleRota — Reptile Tracker

Promoted from research idea `apps/ideas/scale-rota` (subscription cohort). A standalone Tini Apps product
with its own design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** log feeding, sheds, weights and enclosure care per animal, fast.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.scalerota`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No server, no RevenueCat.
- Free: one animal, unlimited logs. Pro ($1.99/month, $19.99/year hypothesis): more animals, local
  feeding-day reminders, CSV export, JSON backup/restore. Records stay readable and editable if Pro lapses.

## Design

Terrarium roster. Warm basking-lamp canvas, deep vivarium-green label strips, amber lamp accents
(`src/ui/palette.ts`, contrast unit tested in both themes). Each animal is a tile styled like an enclosure
label (punched tag hole, caps enclosure code, lamp dot) with a slab-serif name (Rockwell / condensed sans),
geometric caps labels (Futura / sans-serif-medium) and Avenir Next body text.

Primary interaction: a thumb-height quick-log bar along the bottom of every tile — **Fed · Refused · Shed ·
Weigh**. Fed/Refused/Shed save immediately for today (Fed reuses the last food item and count) and show an
undo snackbar for 6 s; Weigh opens the form because it needs a number. The roster keeps the owner's order so
tiles never jump under the thumb after a log. Feeding status is written in words with a shape marker
(▲ PAST FEEDING DAY, ● FEEDING DAY, ○ ON ROTA, – NO INTERVAL / NO FEED LOGGED). The snackbar slide is
skipped when Reduce Motion is on.

## Domain rules (`src/domain/roster.ts`)

- Next feeding = last feeding entry (any outcome) + the owner's interval in days. No interval → no date.
- Days since last meal counts only feeds with outcome "eaten".
- Refusal streak = consecutive "refused" feeds counting back from the newest feed (same-day entries ordered
  by log time); regurgitated breaks it. Non-feed entries do not.
- Shed gaps = days between consecutive distinct shed dates, newest first, up to three.
- Weight trend = latest vs previous weight, delta in grams and % change to one decimal; no % from a zero base.
- Weight is integer grams (strict parsing). Length is entered in cm with ≤1 decimal and stored as integer mm.
- CSV guards against spreadsheet formula injection. Backups are validated as a whole (types, bounds, ids,
  duplicates, animal links, format, version) before a confirmed, transactional replace.

## Safety boundaries

Record keeper only. No veterinary, health or husbandry advice; refusals, sheds and weight changes are
described, never interpreted; no suggested feeding schedules. The app shows a neutral line pointing to a
reptile veterinarian. No account, no telemetry, data stays on device.

## Run

```sh
npm install
npm run ios -w @foundry/scalerota      # native build; expo-iap does not run in Expo Go
npm test -w @foundry/scalerota
npm run typecheck -w @foundry/scalerota
```

In-app purchases only return products on a build signed for the real bundle ID with products
configured in App Store Connect / Play Console (or a StoreKit configuration file in Xcode).

## Release status

See `STORE-LISTING-DRAFT.md` and `QA.md`. Store submission needs explicit owner sign-off.
