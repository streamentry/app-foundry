# Hatchpar: product-specific design brief

2026-12-24, launch-factory draft. Assumptions until five target users are observed.

**Audience / accessibility needs:** One or two people in a small, hot, bright or dark space, with wet or gloved hands. Large figures, 48pt targets, steppers instead of typing where a value moves in steps, text scaling, no meaning by color alone.

**One job the first screen must accomplish:** Show how much of each item is still to make for the open day.

**Current alternative, point of improvement:** Memory, or a sheet on the fridge with last week's numbers. See `BRIEF.md`. Competitor captures: not taken.

**Design thesis:** *The pans on the counter.* Each item is a hotel pan seen from the side, filled to scale: steel is on hand, orange is still to make, green is made. Ticking a pan fills it. The pan should endure; colors and type may change.

**Hierarchy / flow:** 1. Prep: the day, how many are left to make, a board of pans. 2. Pan: on hand, how much to make, and why this much. 3. Plan: where, when, how many customers. 4. Close: customers served and what became of each item. 5. Menu, History, Settings.

**Unconventional choice:** "Ran out" asks for a time. A bar for a day that ran out is drawn hollow, because its height is an estimate.

**Typography:** Futura Bold (iOS) and the system black face (Android) for figures, like a menu board. System sans for the rest. No font files. Growth limits in `src/domain/growth.ts`; at the accessibility sizes the board is one column.

**Palettes:** Cool steel grey, white cards. Orange only for what is still to make, green for what is ready, berry for what ran out or cannot be used. Values in `src/ui/palette.ts`; `tests/palette.test.mjs` holds text to 4.5:1 and pan edges to 3:1 in both themes.

**Shape / density:** 16pt cards without borders, pill buttons and chips, a two-column board that widens on tablets.

**Icons and controls:** `@foundry/icons`, semibold. One filled button per screen.

**Art direction:** Original vector icon (`assets/icon.svg`): one pan, part full. No photographs or generated art.

**Motion:** System transitions only, so reduced motion needs no alternative.

**Different from Pricerung** (closest sibling) in: hierarchy (a dated plan, not a catalogue), composition (a board of tiles, not ranked rows), typography (Futura, not condensed Avenir), shape (soft cards and pills, not square printed labels), imagery (pans, not a ladder), interaction (tick, step and count, not type and rank). Storage and form helpers are shared by copy.

**States:** Nothing yet, menu without a plan, open plan, everything made, enough of everything, leftovers past the owner's limit, a plan for a later day, unticked items when closing, a half-finished count that comes back, after a finished day, unreadable record (kept on disk and counted), failed save (refused with an alert), unreadable data (nothing is overwritten until the owner starts again).

**Return nudges.** Off until the owner accepts an offer shown after the first finished day. Voice: the calm one on the truck, wiping down; no exclamation marks.
- *Count leftovers:* one hour after the open day ends, or 9:00 the next morning after a late service. "What came back from Canal Market? Count the pans before they get washed."
- *Plan a usual day:* the evening before a weekday served twice in four weeks. "Saturday is usually Canal Market. No list yet. Last time you served 180."
- *Ran out twice running:* the unusual one. "Brisket: gone by 1:10 pm. Twice in a row now."
- Only one is ever pending and never two on one day. They are about two days apart, except that counting may follow the plan reminder for the same day. Never the same one within 14 days, nothing after 21 days of silence, paused after three ignored. Times come from the records, so opening the app does not push one away. Copy is an agent draft: **human review pending**.

**Review request:** `@foundry/review-request`, completed when a day is closed, asked at rest on the Prep screen, never before the reminder offer is answered.

**Platform differences:** iOS form sheets; Android modals.

**Localization:** English only in 1.0. Other languages and RTL are not done.

**Usability targets:** First list (three items, one pitch) under three minutes unaided. A six-item day closed in under 90 seconds. Not yet measured.

**Anti-patterns:** (1) No default answer when closing a day. (2) No claim that food is safe to use. (3) No money figures: the app does not know costs.

**Usage statistics and privacy:** `<TelemetryProvider>` wraps the root in `app/_layout.tsx`; the switch is in Settings, About. One extra coarse event, `feature_used`, with `day_planned`, `day_closed` or `list_shared`. No names, places, amounts or customer numbers.

**Design-review evidence:** see `QA.md`.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) and Pixel 6a. Dataset: 40 items, 20 pitches, 600 finished days. Flow: open, tick a pan, edit one, close the day.

```json
{
  "ios": { "coldStartP90Ms": 1400, "feedbackP95Ms": 80, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2000, "feedbackP95Ms": 120, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 45 }
}
```
