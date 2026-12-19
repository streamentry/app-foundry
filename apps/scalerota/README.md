# ScaleRota — Reptile Tracker

Promoted from research idea `apps/ideas/scale-rota` (subscription cohort). A standalone Tini Apps product
with its own design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** log feeding, sheds, weights and enclosure care per animal, fast.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.scalerota`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No billing server, no RevenueCat.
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

### Icons

Native symbols via `@foundry/icons`, in the terrarium's round, label-tag language: circular `IconButton`s (tile fill,
hairline rule) for Settings and Edit; a deep-green disc with `animal` at the end of the lamp bar on each header; a
small `animal` mark in every label strip. The quick-log bar stacks a 22pt accent symbol above each caps word:
`leaf` Fed, `close` Refused, `swap` Shed, `weight` Weigh (closest registry names; see requested additions). Feeding
status uses symbols (`overdue`, `soon`, `todo`, `info`) in place of the old text shapes, still with the status
word. Care-log kinds get `leaf`, `swap`, `weight`, `home`, `note`; stat cards lead with a symbol; selected chips show
a `save` check. Empty states centre a large deep-green disc, one line and the action. Tiles end in `chevronRight`.

## Domain rules (`src/domain/roster.ts`)

- Next feeding = last feeding entry (any outcome) + the owner's interval in days. No interval → no date.
- Days since last meal counts only feeds with outcome "eaten".
- Refusal streak = consecutive "refused" feeds counting back from the newest feed (same-day entries ordered
  by log time); regurgitated breaks it. Non-feed entries do not.
- Shed gaps = days between consecutive distinct shed dates, newest first, up to three.
- Weight trend = latest vs previous weight, delta in grams and % change to one decimal; no % from a zero base.
- Weight is integer grams (strict parsing). Length is entered in cm with ≤1 decimal and stored as integer mm.
- Weight chart (`src/domain/history.ts`): the last 12 weigh-ins oldest→newest, shown from two weigh-ins; neutral
  colours, min/max only, no targets or interpretation. Care-log filter counts every kind and keeps newest-first order.
- Display dates (`src/domain/dates.ts`) are short and relative ("4 Dec · 10 days ago"); storage, CSV, backups and
  date fields stay ISO.
- Recovery copy: before a confirmed restore or "Delete all" the current records are written to one local file
  (`scalerota-recovery.json`, app documents); if that fails the destructive step does not run. Settings offers Undo
  (validated with the backup parser, then a confirmed replace) and Discard. Free and Pro alike.
- CSV guards against spreadsheet formula injection. Backups are validated as a whole (types, bounds, ids,
  duplicates, animal links, format, version) before a confirmed, transactional replace.

## Safety boundaries

Record keeper only. No veterinary, health or husbandry advice; refusals, sheds and weight changes are
described, never interpreted; no suggested feeding schedules. The app shows a neutral line pointing to a
reptile veterinarian. No account. Records stay on the device. Anonymous usage statistics
(app opens, session length, feature counts) go to our own server and can be turned off in Settings (`docs/TELEMETRY.md`).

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
