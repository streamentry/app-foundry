# HullLedger — product-specific design brief

Status: written 2026-12-13 by the app-improve cycle (run 20261213-1505) from the source on this branch and the
existing `README.md` design notes. Not device-tested beyond the iPad simulator pass recorded in `QA.md`. Every
audience, usability and performance statement below is an **assumption** until boat owners are observed and signed
builds are measured. Human design review: pending.

**Audience / accessibility needs:** Owners of one or a few recreational boats (outboard and inboard powerboats,
sailboats with an auxiliary engine, personal watercraft, pontoons) who do some of their own maintenance and pay a
yard for the rest. They read the app on a dock, in a cockpit or in the garage, often in bright light, sometimes with
wet hands and reading glasses off. They need large figures, status in words, 44pt / 48dp targets, system text
scaling and text contrast of 4.5:1 or better in both themes (unit tested in `tests/palette.test.mjs`). Some use
VoiceOver or TalkBack and need dates and engine hours spoken as words.

**One job the first screen must accomplish:** For each vessel, show the engine-hour meter and whether anything needs
attention now or soon, in one glance. One primary action adds a vessel (free plan: one).

**Success condition:** The owner can tell what to service or replace next and log it in under a minute. Usability
target (assumption, not validated): a new owner adds a vessel, one service item and its last service in under three
minutes.

**Current alternative and point of improvement:** A paper engine log, stickers on the engine, the yard's invoices, or
a phone note. None counts months and engine hours together. HullLedger counts both, from the owner's own intervals,
whichever comes first, and keeps one meter timeline that refuses backwards readings unless the owner confirms a reset.

**Design thesis and enduring principles:** *A nautical chart table and a launch-prep ledger.* The vessel is charted:
a title block, a depth-tinted hour-meter panel (the sounding), and ruled ledger lines with dotted leaders running to
the due figure. What should endure: the owner's own intervals and dates (never suggested), status that is always a
word plus a symbol, integer tenths for hours and integer minor units for money, and records that are never invented
(nothing is due before the first logged service). Colours, typefaces and platform materials may evolve.

**Information architecture and primary interaction:**
1. Fleet ("Vessels"): chart-table title block with today's date and the compass rose, then one double-ruled panel
   per vessel (name, type, registration, meter, overall status tag, service and expiry counts, launch-prep
   progress). Footer: Add vessel.
2. Vessel: title block, the depth-tinted hour-meter panel with Log hours, a **Next up** slip for the single most
   urgent overdue / due-soon item (absent when nothing is due), then three tabs: Service, Expiry, Prep.
3. Service item: Next due panel with both limits (by date, by engine hours), the interval sentence, then the service
   log. Footer: Log service.
4. Forms (modal sheets): vessel, service item, log service, hour meter, equipment date. Native date pickers; chips
   for kinds; decimal pads for hours and cost. Hour fields show a live line comparing the typed value with the meter
   timeline.
5. Settings: plan, reminders (Pro), records (last backup stamp, CSV export, backup, restore — Pro), delete all, about.
6. Pro: perks and the two store subscriptions (top-5 cohort; keeps its existing billing).

**Composition:** One content column, max 720pt on iPad and landscape. The hour-meter sounding is the visual anchor on
the vessel screen; the vessel panels and compass rose anchor the fleet screen. Ledgers are ruled lines, not cards.

**Typography:** Futura (Android: sans-serif-condensed) for title-block lettering, caps kickers and tabs. Avenir Next
italic with tabular figures (Android: sans-serif-medium italic) for "soundings": hours, dates and money. System font
for body text so Dynamic Type and Android font scale behave natively. Figures never clip at the largest sizes; rows
wrap instead.

**Semantic light / dark colours** (`src/ui/palette.ts`):
- Light: canvas `#EFE6CF` (chart buff), paper `#FAF5E8`, depth `#D8E7EC`, ink `#10263B`, muted `#4A5865`,
  rule `#BCAE8E`, accent `#1C5A85`, onAccent `#FFFFFF`, overdue `#9C1C5A` (chart magenta), soon `#7E4500`,
  ahead `#1E5E4D`, onStatus `#FFFFFF`.
- Dark: canvas `#0A1621`, paper `#11212F`, depth `#15303F`, ink `#E9EEF1`, muted `#A8B6C1`, rule `#2E4456`,
  accent `#83C5EC`, onAccent `#07131D`, overdue `#FF93C4`, soon `#F2BE70`, ahead `#80D4B9`, onStatus `#07131D`.
Sea-blue accent marks the primary action and symbols. Magenta, amber and green are used only for status, always
with the status word. Rule and depth are decorative and carry no text alone.

**Shape and density:** Square corners everywhere (chart neatlines): a 2pt outer rule with a hairline inner rule on
panels, square ruled icon buttons, filled square status tags. Medium-high density on ledgers (one line plus a status
line per item) and medium on the fleet screen.

**Icons:** `@foundry/icons` only, drawn like chart marks: square, neatline-ruled `IconButton`s (2pt accent rule,
semibold 22pt) for Settings and Edit; accent symbols at 16–20pt beside caps kickers and section labels. Anchors:
`anchor` (fleet title), `boat` (vessel panels and header, no-vessel empty state), `wrench` (service), `calendar`
(expiry), `shield` (empty expiry), `list` (launch prep), `gauge` (hour meter and meter feedback), `engine` (no
service items), `warning` (Next up and meter warnings), `backup` (last backup stamp). Status tags carry a symbol in
the `onStatus` colour beside the word. Rows end in a muted `chevronRight`.

**Signature visual element:** The hour-meter sounding: a large italic tabular figure on a shallow-water depth tint
inside a double neatline, captioned with the reading date and count. Supported by the graduated latitude-scale rule
under each title, dotted leaders on ledger lines and a single compass rose on the fleet screen.

**Imagery and illustration:** No photographs, stock art or boat illustrations. The compass rose and scale rule are
built from Views. Empty states are a dashed panel with a depth-tinted disc, a symbol, one line and the action. No
maker logos, flag states or trademarks. The app icon is an original in-repo asset.

**Motion and reduced motion (as built):** No `Animated`, Reanimated or decorative motion. Pressed state changes the
background to the depth tint (no scale). Transitions are the native stack and modal sheets. Haptics: selection on
choice changes, success on saves. The OS reduced-motion setting is not read because the app has no motion of its
own; any future animation must check it first.

**States:**
- Empty fleet: "Start with your boat." with Add vessel.
- Empty service / expiry / prep tabs: designed empty states with their action.
- Loading: labelled spinner. Database error: banner naming the reason.
- Service item before its first logged service: NOT COUNTING with "Log the last service to start counting".
- Meter lower than an earlier reading: a confirmation asks whether the meter was reset; higher than a later reading
  is refused. The live meter line warns of both before saving.
- Future service or reading dates: refused.
- Pro lapsed: records stay readable and editable; adding a second vessel opens Pro.
- Pro without store products: a notice, never a broken purchase button.
- No backup yet: Settings says "No backup file made on this device yet."
- Stale route (deleted record): "This vessel is no longer in your records." with Back.

**Accessibility:** Vessel panels and ledger rows are single buttons whose labels carry the name, the status in words
and the key figures. Tabs announce selection and count. Checklist rows are checkboxes with reorder actions. Dates in
screen-reader labels are spoken as words ("4 December 2027") and hours as "1,234.5 engine hours"; visible text keeps
ISO dates and "h" for the tabular columns.

**Platform differences:** iOS native stack with swipe-back and "Vessels" as the back title; Android hardware back.
Native date pickers. Share sheet for CSV and backup. `MIN_TARGET` 44 (iOS) / 48 (Android). Fonts switch to the
Android system families.

**Localization / RTL:** English only today. Layout uses row direction without fixed left/right offsets. Currency is
the owner's own, stored in integer minor units. Localisation should follow `@foundry/i18n` once it lands on `main`.

**Usability targets:** Assumption, not validated: first vessel, item and logged service in under three minutes; the
"whichever first" due line understood without help (to be observed).

**Closest siblings and difference:** Acrefolio (home-system service) and CertOak (certification credits) share the
free / Pro model. HullLedger differs in:
- *Information hierarchy:* an engine-hour meter plus months, whichever first, with a single meter timeline per vessel.
- *Screen composition:* chart title blocks, double neatlines and dotted-leader ledger lines, not survey cards
  (Acrefolio) or a dial with recessed wells (CertOak).
- *Typography:* Futura title lettering and italic tabular soundings; no serif and no condensed-sans-only system.
- *Imagery:* compass rose and latitude scale rule, not a survey line or a 60-graduation dial.

**Anti-patterns:** (1) Never call a boat or equipment safe, approved, compliant or seaworthy. (2) No suggested
intervals or expiry dates; starter launch-prep lines are labelled generic. (3) No colour-only status. (4) No
maker logos, no stock boat photos. (5) No invented starting point for due math. (6) No decorative animation.

## Added in run 20261213-1505

Pure logic unit tested; not yet checked on a device.
- Live meter line under hour fields on Log hours and Log service.
- Next up slip on the vessel screen.
- Spoken dates and engine hours in screen-reader labels.
- Last backup stamp in Settings (records when a backup file was made; the share sheet cannot confirm where it went).

## Added in run 20261217-0014

Pure logic unit tested; not yet checked on a device.
- Log service: a square, accent-ruled **Use meter** chip (`gauge`, italic tabular figure) under the hours field while
  it is empty; it copies the latest meter value on or before the chosen date.
- Service log rows carry a muted running column: `history` symbol, "+N days" / "+N months" and "+X h" since the
  previous service (spoken with "since the previous service").
- Restore confirmation names the backup date and age and how many more records this device holds.
- Screen readers hear a meter warning once when it appears (iOS ignores live regions) and a one-line confirmation
  after every save. No visible change.
- Store: translated App Store listings for 12 locales; the app UI stays English until `@foundry/i18n` lands.

## Performance budgets (targets, not yet measured)

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: normal is 1 vessel with 12
service items, 300 log entries, 200 meter readings and 10 equipment dates; demanding is 10 vessels with 3,000 entries
and 2,000 readings (Pro). Flow: cold start, open a vessel, log hours, return to the fleet.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 45 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 50 }
}
```
