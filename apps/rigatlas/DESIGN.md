# RigAtlas — product-specific design brief

Status: written 2026-12-13 by the app-improve cycle (run 20261213-2012) from the source on this branch and the
design notes in `README.md`. Not device-tested beyond the iPad simulator pass recorded in `QA.md`. Every audience,
usability and performance statement below is an **assumption** until RV owners are observed and signed builds are
measured. Human design review: pending.

**Audience / accessibility needs:** Owners of one or a few RVs (class A/B/C motorhomes, travel trailers, fifth
wheels, camper vans, truck campers) who do some of their own maintenance and use a shop for the rest. Many are
retired and travel full- or part-time. They use the app at a campsite, in a storage lot or at a dump station, often in
bright sun, sometimes without reading glasses. They need large figures, status in words, 44pt / 48dp targets, system
text scaling and text contrast of 4.5:1 or better in both themes (unit tested in `tests/palette.test.mjs`). Some use
VoiceOver or TalkBack and need dates spoken as words.

**One job the first screen must accomplish:** For the selected rig, show its meters and which component comes due
first, in one glance. One primary action: Log service (Add component when the rig has none; Add rig on first run).

**Success condition:** The owner can tell what to service next and log it, readings included, in under a minute.
Usability target (assumption, not validated): a new owner adds a rig, one component and its last service in under
three minutes.

**Current alternative and point of improvement:** A paper logbook in the glovebox, shop invoices, stickers on the
generator, or a phone note. None counts months, miles and generator hours together. RigAtlas counts all three from the
owner's own intervals, whichever comes first, and keeps one timeline per meter that asks before a reading goes
backwards.

**Design thesis and enduring principles:** *A road atlas for one rig.* Each rig is an atlas page with a framed map
header; its components are the page index with grid references and route tags; meters are odometer drums. What should
endure: the owner's own intervals (never suggested), status that is always a word plus a symbol, whole-number meters
and integer minor units for money, and no invented starting point (nothing is due before the first logged service).
Colours, typefaces and platform materials may evolve.

**Information architecture and primary interaction:**
1. Atlas page (home): map-frame header (page number, rig type, name, distance unit, Settings), rig tabs (P1, P2…,
   "Rig (Pro)", Edit), meter drums (odometer, generator hours, engine hours when used), the legend (components /
   overdue / due soon), the index sorted by first due, and the two seasonal checklist cards. Footer: Log service.
2. Component: header with grid reference and route shield, the Next due panel (one line per interval, the first one
   marked FIRST), the owner's schedule and its source, then the service log. Footer: Log service.
3. Forms (modal sheets): rig, component, log service, meter log. Native date pickers; chips for kinds and performer;
   number pads for readings and cost. Reading fields show a live line comparing the typed value with that meter's
   timeline; empty service readings offer "Use <current value>" when the service date is not before the latest reading.
4. Checklist: the owner's de-winterize or winterize list; starter items only on request.
5. Settings: plan, reminders (Pro), records (CSV export, backup with its last-made stamp, restore — Pro), delete all,
   about. Pro: perks and the two store subscriptions (top-5 cohort; keeps its existing billing).

**Composition:** One content column, max 720pt on iPad and landscape. The map-frame header and the odometer drums are
the visual anchors above the fold; the index is a list of ruled rows, not cards. Seasonal cards sit side by side and
wrap on narrow widths.

**Typography:** Futura (Android: sans-serif-condensed) for road-sign display: titles, route shields, section heads.
Avenir Next (Android: sans-serif) for body. Menlo (Android: monospace) for drums, grid references, dates and figures.
Figures never clip at the largest sizes; rows wrap instead.

**Semantic light / dark colours** (`src/ui/palette.ts`):
- Light: canvas `#F6F0DC` (atlas paper), paper `#FFFCF2`, ink `#15233F` (map navy), muted `#4B5670`, grid `#C3D3E3`,
  rule `#CDBF9C`, accent `#1C4A93` (route blue), onAccent `#FFFFFF`, shieldBand / overdue `#B0281F` (route red), soon
  `#8A4B00`, ok `#1A6640` (highway green), statusTint `#EDE4C8`, drum `#15233F` with `#FFF6D8` digits.
- Dark: canvas `#0D1422`, paper `#162038`, ink `#EEF2FA`, muted `#A8B3CA`, grid `#253553`, rule `#33415F`, accent
  `#8DB4FF`, onAccent `#0B1530`, shieldBand `#E0574C`, overdue `#FF8F84`, soon `#FFC46B`, ok `#6CD6A0`, statusTint
  `#1E2A45`, drum `#050A14` with `#F7E9B8` digits.
Route blue marks actions and symbols. Red, amber and green are used only for status, always with the status word.
Grid and rule are decorative and never carry text.

**Shape and density:** Map frames with a 1.5pt ink border and a route-red rule under each header; index rows with
near-square corners; rounded map-legend route tags; road-sign status plates; 10pt-corner panels for due and seasonal
cards; 12pt-corner, 2pt-bordered 48pt icon buttons. Medium-high density on the index (kicker, name, first-due line and
sign), medium on forms.

**Icons:** `@foundry/icons` only (see `README.md` § Icons). Semibold 13–22pt in controls, plates and kickers; regular
for large symbols. Anchors: `truck` (atlas header, empty state), `gauge` / `bolt` / `engine` (meters, and the
"Use current" fill), component kinds via `COMPONENT_ICON`, `thermometer` / `sun` (seasons). Status plates pair
`overdue` / `soon` / `ok` / `calendar` with the word. Rows end in a muted `chevronRight`.

**Signature visual element:** The odometer drum: six-digit dark drum windows with paper-coloured figures, one card
per meter, the whole card a button to the meter log. Supported by the framed map header with A–D grid letters along
its edge and the grid-reference column of the index.

**Imagery and illustration:** No photographs, stock art or vehicle illustrations. Map grid, drums and route tags are
built from Views. No manufacturer logos, road-sign reproductions of a real agency or trademarks. The app icon is an
original in-repo asset.

**Motion and reduced motion (as built):** No `Animated`, Reanimated or decorative motion. Pressed state tints the
background or dims the drum card. Transitions are the native stack and modal sheets. Haptics: selection on choice
changes, success on saves. The OS reduced-motion setting is not read because the app has no motion of its own; any
future animation must check it first.

**States:**
- First run: "Start with one rig." with Add rig.
- Rig without components: "No components yet." with Add component as the footer action.
- Component before its first service: UNSCHEDULED with "log a service to start counting".
- Loading: labelled spinner. Database error: banner naming the reason.
- Meter lower than an earlier value (or higher than a later one): the live line warns while typing; Save asks
  "Meter would go backwards" and saves nothing unless the owner chooses Save anyway.
- Pro lapsed: records stay readable and editable; adding a second rig opens Pro.
- Pro without store products: a notice, never a broken purchase button.
- No backup yet (Pro): "No backup file made on this device yet."
- Stale route (deleted record): "This component is no longer in your records." with Back or Close.

**Accessibility:** Index rows and meter cards are single buttons whose labels carry the name, status in words and
key figures. Rig tabs announce selection. Due lines name their dimension and which comes first. Dates in
screen-reader labels are spoken as words ("4 December 2027"); visible text keeps ISO dates for the mono columns.

**Platform differences:** iOS native stack with swipe-back; Android hardware back. Native date pickers. Share sheet
for CSV and backup; system file picker for restore. `MIN_TARGET` 44 (iOS) / 48 (Android). Fonts switch to Android
system families.

**Localization / RTL:** English only today. Layout uses row direction without fixed left/right offsets. Currency is
the owner's own, in integer minor units; distance is miles or kilometres per rig. Localisation should follow the
shared `@foundry/i18n` package once it lands on `main`.

**Usability targets:** Assumption, not validated: first rig, component and logged service in under three minutes;
the "whichever first" line understood without help (to be observed).

**Closest siblings and difference:** HullLedger (boat engine hours) and Acrefolio (home systems) share the free / Pro
model and the "whichever first" idea. RigAtlas differs in:
- *Information hierarchy:* three meters (distance, generator hours, engine hours) plus months, with the index sorted by
  first due and grid references, rather than one hour meter (HullLedger).
- *Screen composition:* framed atlas pages with grid letters, an index and odometer drums, not chart neatlines and
  ledger leaders (HullLedger) or survey cards (Acrefolio).
- *Typography:* Futura road-sign display with Menlo drum figures; no italic soundings.
- *Imagery:* map grid, route tags and road-sign plates, not a compass rose or survey line.

**Anti-patterns:** (1) Never call a rig roadworthy, safe, certified or compliant. (2) No suggested or manufacturer
intervals; starter checklist items are the owner's to edit. (3) No colour-only status. (4) No manufacturer logos or
stock RV photos. (5) No invented starting point for due math. (6) No decorative animation. (7) No reminders for
mileage or hours, which cannot be scheduled.

## Added in run 20261213-2012

Pure logic unit tested; not yet checked on a device.
- Live meter line under reading fields on the meter log and Log service.
- "Use current" fill for empty service readings.
- Spoken dates in screen-reader labels.
- Last backup stamp in Settings (records when a backup file was made; the share sheet cannot confirm where it went).

## Added in run 20261217-0512

Pure logic unit tested; not yet checked on a device.
- Log service shows a dashed "NEXT DUE AFTER THIS" box above Cost: what this entry sets as the next due date, distance
  and hours, computed with the same arithmetic as the Next due panel. Hidden when a later or same-day service exists.
- Each scheduled Next due line carries a 6pt route bar (track `grid`, fill in the status colour, square ends) showing
  how much of the interval is used. Decorative: hidden from screen readers; the status word still carries meaning.
- VoiceOver/TalkBack: a meter warning is announced once when it appears; saves announce "Service saved" /
  "Reading saved".
- Restore confirmation names the backup's made date and age and, when this device holds more, how many more records
  of each type. Counts are stated as facts, never as losses.
- App Store listings in 12 more locales (`store-locales.cjs`). The app UI stays English until `@foundry/i18n` lands.

## Performance budgets (targets, not yet measured)

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: normal is 1 rig with 15
components, 300 service entries, 300 meter readings and 40 checklist items; demanding is 10 rigs with 3,000 entries
and 3,000 readings (Pro). Flow: cold start, open a component, log a service, return to the atlas page.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 45 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 50 }
}
```
