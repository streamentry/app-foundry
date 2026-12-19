# ScaleRota — design brief

**Store title:** Reptile Tracker: ScaleRota · **Bundle:** `app.runlumi.tiniapps.scalerota` · offline, no account.
Subscription cohort rank 5. Billing via `expo-iap` through `@foundry/pro-access` (kept: top-5 cohort app). Free: one
animal, unlimited logs. Pro: more animals, feeding-day reminders, CSV export, backup and restore.

Written 2026-12-14 by the app-improve cycle from the shipped 1.0.0 build and `README.md`. Its budgets and the
competitor comparison are assumptions, not yet validated with users or measured on devices.

## Audience and accessibility

Hobby keepers and small breeders with one to dozens of snakes, geckos, lizards or tortoises. They log standing at a
rack or enclosure, often with one hand (the other holds a feeder or the animal), sometimes in dim rooms. Needs:
44pt/48dp targets (quick-log cells are taller), status in words and symbols, VoiceOver/TalkBack labels on every tile
and action, custom screen-reader actions on each tile (Fed, Refused, Shed, Weigh) so a tile is one stop, Dynamic Type,
reduced motion (the undo snackbar does not slide), both themes.

## Job and success

Record a feed, refusal, shed or weight the moment it happens and see, per animal, the days since the last meal and the
next feeding day from the keeper's own interval. Success: a feed is logged in one tap from the roster with an undo; a
keeper can answer "when did she last shed?" and "is he gaining?" from the animal page in seconds.

## Thesis

**A terrarium label rack.** Each animal is an enclosure label — deep vivarium-green strip with a punched tag hole, caps
enclosure code and an amber lamp dot — on a warm basking-lamp canvas. The verb lives at thumb height: a quick-log bar
along the bottom of every tile. Records, not advice.

## Information architecture and primary interaction

- **Roster** (home): lamp header with a tally ("3 animals · 1 feeding day today"), one tile per animal in the
  keeper's own order (tiles never re-sort after a log), Add animal at the bottom. Settings is a round icon button.
- **Tile:** label strip, slab-serif name, species/morph/sex line, a big "6d since last meal" figure, the feeding status
  (symbol + caps word + line), an extra line (refusal streak, last shed and weight with friendly dates), and the
  quick-log bar **Fed · Refused · Shed · Weigh**. Fed/Refused/Shed save for today (Fed reuses the last food item and
  count) and show a 6 s undo snackbar; Weigh opens the form.
- **Animal page:** label strip, header, stat cards (Last meal, Next feeding, Refusals in a row, Sheds, Weight with a
  chart of the last 12 weigh-ins), then the care log with filter chips (All + each kind with a count) and Log entry.
- **Entry form** and **animal form**: native sheets with chips, steppers-by-keyboard and the OS date picker.
- **Settings:** recovery copy (only when one exists), plan, reminders, records (CSV, backup, restore, delete all),
  about.

## Composition, typography, colour, shape

- Type: Rockwell slab (Android `sans-serif-condensed`) for names and big figures; Futura caps (Android
  `sans-serif-medium`) for label strips, kickers and quick-log words; Avenir Next body (Android `sans-serif`).
- Light: canvas #FBF0DA, tile #FFFBF3, band #16362E, ink #1B2621, muted #56605A, accent #1E5B4A, lamp #F2A73A,
  overdue #A3341A, today #875000. Dark: canvas #0E1714, tile #16231E, band #24473C, ink #F2EBDC, muted #B7C1B9,
  accent #F2B85A, overdue #FF9479, today #F6C76E, upcoming #8FD1B4. Contrast pairs are unit-tested
  (`tests/palette.test.mjs`).
- Shape: 14pt tile radius, 10pt fields, pill chips and buttons, round 48pt icon buttons; hairline rules.
- Weight chart: square-topped bars in muted ink with the newest in accent, min/max grams in tabular figures, no
  target lines and no red/green — a record, not a verdict.

## Imagery and icons

`@foundry/icons` only, semibold in controls: `feed`, `refuse`, `shed`, `weight` (quick log), `animal` (label strips,
header disc, empty state), `overdue`/`soon`/`todo`/`info` (feeding status), `medical` (enclosure care), `note`,
`history`, `list`, `restore`, `undo`. App icon: original vector (`assets/icon.svg`). No photos or species art.

## Motion and haptics

Only the undo snackbar moves (180 ms slide/fade; instant with Reduce Motion). Success haptic on saving an entry or
animal; selection haptic on chips. None for errors.

## States

- First launch: dashed enclosure card with a green `animal` disc, "Label your first enclosure.", one line, Add animal.
- No interval: status "NO INTERVAL", line "No feeding interval set". Interval but no feed: "NO FEED LOGGED".
- Free plan, second animal: opens the Pro screen; existing records stay editable. No store products: a notice, never a
  broken button.
- Care log empty: note symbol and "Nothing logged yet." Filter chips appear only when two or more kinds exist.
- Restore or Delete all: a recovery copy of the previous records is written first (if that fails, nothing is
  changed); Settings then offers Undo and Discard until the keeper chooses.
- Records unreadable: an error banner on the roster; nothing is overwritten.

## Platform differences

iOS: SF Symbols, Rockwell/Futura/Avenir Next, native stack with swipe back, inline date picker. Android: Material
Symbols, system fonts above, default date dialog, a "Feeding days" notification channel. iPad/landscape: content
column ≤720pt.

## Anti-patterns

No veterinary, health or husbandry advice; no suggested feeding schedules; no interpretation of refusals, sheds or
weight changes (no red "weight loss" warnings). No account, sync, third-party analytics, ads or social features. Anonymous usage statistics only, with an off switch in Settings. No tiles that
re-sort under the thumb. No colour-only status.

## Differences from the closest Foundry apps and competitors

Versus Leafcue (closest sibling tracker): roster of label tiles with a four-action bar instead of a due-sorted list
with one drop button; slab/caps label typography instead of rounded humanist; enclosure-label imagery; snackbar undo
for several log kinds. Versus reptile care apps built around species care sheets: no species care sheets or
advice, one-tap logging from the roster, offline with no account.

## Numeric budgets (signed release builds; assumptions)

```json
{ "coldLaunchToFirstUsableActionMs": 1500, "inputFeedbackMs": 100, "slowFramesPct": 2, "peakMemoryMB": 220, "downloadSizeMB": 30 }
```
