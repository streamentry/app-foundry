# Leafcue — design brief

**Store title:** Leafcue: Plant Watering · **Bundle:** `app.runlumi.tiniapps.leafcue` · free, offline, no account.
Origin: ASO cohort rank 2 (`docs/research/2026-12-13-offline-aso-top20.md`), keyword `plant watering reminder`.
Replaces the prototype `apps/plant-watering` (Canopy Plant Care) as the store product.

## Audience and accessibility

Houseplant and balcony-garden owners of any age who forget to water, many with 5–30 plants. They look at the
phone for a few seconds, often standing in the room. Large type and targets, every status in words, VoiceOver and
TalkBack labels for each plant row and button, Dynamic Type everywhere, reduced-motion safe (no motion at all).

## Job and success

Answer "who needs water today?" in one glance, let the user record a watering with one tap, and remind them on the
day. Success: open, water, close in under five seconds; a plant is never marked watered by accident without an undo.

## Thesis

**A greenhouse tag.** Pale leaf-green paper, deep-green ink, and one drop as the verb. The home screen is a count
("3 plants need water") and a list sorted by due date; the drop button is the only filled control on a row.
Competitors lead with plant identification, AI diagnosis and paywalls; Leafcue is a schedule and nothing else.

## Information architecture and primary interaction

One home screen (Today): date, big count with a Water all button, then "Water now" and "Coming up" lists. Add and
Settings are icon buttons in the header. Plant form is a modal sheet: name, room, water every, last watered, next
watering preview. Settings is a pushed screen: reminders switch and hour, Privacy, Support, Delete all.
Interaction: tap the drop on a row to water; an Undo bar appears for six seconds. On a due plant the sheet also offers
**Snooze a day** (soil still wet): the due day moves to tomorrow, no watering is recorded, the reminder follows, and
watering or changing the schedule clears it. An existing plant's sheet shows **Recent waterings** (up to eight drops
with dates, newest in accent) and, from three waterings on, "You water about every N days" with a **Use N days**
chip. That line describes the user's own habit, never care advice. Settings has a **Data** box: Save backup (JSON
through the share sheet) and Restore backup (whole file validated, then a confirmation stating the count; settings
are not restored because reminder permission belongs to the device).
Screen readers: each plant row exposes custom actions Water, Snooze a day and open, because the drop button inside
the row is not reachable as a separate element.

## Composition, typography, colour, shape

- Hero card: deep green with a 76 pt count and one drop pip per thirsty plant; when all are watered it turns to a
  pale tint with a check and the next due plant.
- Rows: 52 pt room tile tinted by status, name (Avenir Next 18 bold), a status line (icon + words + "every 7d"),
  a 6 pt thirst bar, and a 48 pt drop button. 22 pt row radius, 28 pt hero radius, pill buttons.
- Light: bg #F2F4EA, card #FFFFFB, ink #1B2A1F, accent #2E6A3A, late #A13C18, today #7A4F00, soon #1F5873.
  Dark: bg #121711, card #1B221A, ink #EAF1E4, accent #8FD39B, late #FFB59A, today #F2C96B, soon #8CC8E4.
  All text pairs ≥ 4.5:1 (checked by `tests/palette.test.mjs`).
- Status is colour plus symbol plus word: late (overdue icon, "2 days late"), today (drop, "Due today"), soon
  (clock, "Tomorrow"), ok (seal, "In 5 days").

## Imagery and icons

`@foundry/icons` only: drop, leaf, add, settings, bell, calendar, undo, done, overdue, clock, and room glyphs
(sofa, bed, fridge, bathtub, briefcase, tree). App icon: a cream leaf with a vein on deep green. No stock photos,
no plant illustrations (a wrong illustration of someone's plant is worse than none).

## Motion and haptics

No decorative animation. Success haptic on watering and on saving a plant; selection haptic on chips, steppers and
the reminders switch. None for errors or taps that change nothing.

## States

- First launch: leaf in a tinted circle, "No plants yet", one line, Add plant.
- Nothing due: "All watered" card with the next plant and when.
- Late plants: top of the list, terracotta status, thirst bar in terracotta.
- Reminders denied: switch returns to off and an alert offers Open Settings.
- Saved data unreadable: ignored (not overwritten until the user changes something); the app starts empty.
- 200 plants: Add shows "Leafcue holds up to 200 plants."
- Snoozed: the row reads "Tomorrow" with the clock status; the Undo bar says "Snoozed <name>" with a clock.
- Backup rejected: an alert names the reason (not a Leafcue backup, made by a newer Leafcue, damaged plants, too
  large) and nothing is replaced. An empty backup is refused rather than wiping the list.

## Platform differences

iOS: Avenir Next, SF Symbols, modal sheet for the plant form, `Alert` confirmations. Android: sans-serif-medium,
Material Symbols, POST_NOTIFICATIONS requested at the point of need, a "Watering reminders" channel.
iPad: the list is a single column up to its natural width; the hero scales with the layout.

## Anti-patterns

No plant database, AI diagnosis, photo identification, weather logic, streaks, badges or social features. No
per-plant care advice (schedules are the user's own). No ads, account, third-party analytics or paywall. No daily nagging: a
late plant gets one extra reminder, not one per day.

## Differences from the closest Foundry apps and competitors

Versus Foundry's other trackers (list-with-form screens): hero count + drop verb, a thirst bar per row, room tiles,
undo bar. Versus Planta/Greg/PictureThis: no identification or paywall; hierarchy is the schedule, composition is a
count over a list, colour is greenhouse paper with clay-and-straw status, imagery is symbol-only, interaction is
one-tap watering with undo.

## Numeric budgets (signed release builds)

```json
{ "coldLaunchToFirstUsableActionMs": 1500, "inputFeedbackMs": 100, "slowFramesPct": 2, "peakMemoryMB": 220, "downloadSizeMB": 25 }
```
