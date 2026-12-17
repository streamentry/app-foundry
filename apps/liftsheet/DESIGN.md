# LiftSheet — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Mobile mechanics and one-to-three bay shop owners who inspect a car, then have to
explain and price what they found. Gloved or greasy hands, a phone propped on a fender, glare in a driveway. Big
targets, state visible from arm's length, and answers that do not depend on colour.

**One job the first screen must accomplish:** Show open vehicles and what is waiting on a customer's decision, and
start an inspection.

**Current alternative, point of improvement, and competitor screenshots:** A paper checklist and a text message with
a price, or a shop system priced for bigger shops. LiftSheet turns one pass over the car into a graded inspection and
an estimate in the same sheet, and records the customer's decision per item. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _The car, read top to bottom._ The inspection is a vertical rail of
systems, each with a three-state control (OK, Watch, Fix) that can be set with one thumb tap. A Fix item opens its
price in place, so the inspection and the estimate are one surface. What should endure: grading in words and symbols,
integer cents, the customer decision as a record, and the user typing their own labor and parts numbers.

**Distinct content hierarchy / primary action flow:**

1. Home: vehicles in progress as cards (year make model, plate or VIN tail) with a three-segment bar showing counts of
   OK / Watch / Fix, and an "awaiting decision" badge. Primary action: New inspection.
   The two headline counters on the board are filters: tapping **Open** narrows to open inspections, tapping
   **Awaiting decision** narrows to vehicles with pending lines, and tapping the selected counter again shows all;
   the selected cell carries a checkmark and spoken selected state. A header Search control opens a search field matching
   number, vehicle label, plate, VIN, customer or phone digits (formatting ignored). The section label shows "X of Y"
   with a live region; no matches shows an EmptyState with Clear filters. This keeps the 300-vehicle dataset reachable
   in one or two taps without adding a second navigation layer.
2. Vehicle: customer name and phone, year, make, model, plate, optional VIN, odometer (integer, unit km or mi),
   notes. A VIN is stored as typed text. If it has 17 characters and fails the published ISO 3779 check digit, show
   "Check digit does not match — verify the VIN" as a warning, never a block (the check is not valid outside North
   America).
3. Inspection sheet: starter systems are editable generic headings (Brakes, Tires, Suspension, Steering, Fluids,
   Battery and charging, Lights, Belts and hoses, Exhaust, Body and glass). Each item is OK, WATCH or FIX with an
   optional note. WATCH and FIX items can carry an estimate line. Items are never auto-graded by the app.
4. Estimate lines: description, kind (labor, part, fee, sublet), labor hours in whole minutes (shown as h:mm) with a
   shop rate in cents per hour, or qty (hundredths) × unit cost with a markup in basis points for parts. Line total =
   round-half-up per line; the formula is shown. Optional tax rate (basis points, user entered, off by default).
   The total is pinned in a bottom bar.
5. Decision per line: PENDING → APPROVED or DECLINED, each with a record (name, date, method: in person, text, phone,
   email, other). "Approval record — not an electronic signature". The approved total and declined total are shown
   separately; declined work stays on the sheet as history.
6. Share: PDF inspection report (systems, grades with words, notes) and PDF estimate. Customer text via `sms:`.
7. Rates and parts markup: shop labor rate (cents/hour), default parts markup, currency code. No labor-time guides, no
   parts catalogue, no price lookup.
8. Settings: business name and contact, CSV export, JSON backup and restore, delete all data (confirmed twice),
   privacy and support links, one-line scope note.

**Typography / type scales / number treatment:** System sans at heavy weights for state words (OK, WATCH, FIX are 15pt
bold caps with letter spacing). Odometer and money use tabular figures. Estimate total 34pt.

**Semantic light + dark palettes:** Garage-wall indigo with traffic-state colours that always carry a symbol and a word
(workers verify every pair at ≥ 4.5:1 and adjust minimally).

- Light: canvas `#EDEFF2`, panel `#FFFFFF`, well `#DFE3E9`, ink `#12161C`, muted `#454D5A`, rule `#CDD2DA`,
  accent `#2F3E9E`, ok `#1E6B3A`, watch `#8A5A00`, fix `#AE2328`, declined `#5E6670`, onAccent `#FFFFFF`.
- Dark: canvas `#0F1217`, panel `#171B22`, well `#212733`, ink `#EDEFF4`, muted `#A9B1C0`, rule `#2F3644`,
  accent `#9DB0FF`, ok `#7FD19A`, watch `#F0C070`, fix `#FF9C9C`, declined `#A8B0B8`, onAccent `#0B1030`.

**Shape / spacing / density:** Tall rows (64pt) with the three-state control at the trailing edge, 14pt panel radius,
the segmented OK/Watch/Fix control uses 10pt pills with 48pt hit height. Medium density.

**Art direction, image roles, and sources:** No photographs in this version. Each system has an original line
pictogram drawn with Views or `@foundry/icons` symbols. The app icon is an original lift arm raising a car silhouette
outline (SVG in-repo).

**Motion and reduced-motion equivalent:** Setting a state slides the pill indicator 140ms and fires a selection
haptic. With reduced motion the indicator jumps. Saving an approval fires a success haptic.

**First run, empty, loading, success, offline, error and recovery states:** First run: business name and labor rate.
Empty home: car symbol, "No inspections yet", New inspection. No network states. Invalid minutes or money are
rejected with the strict parser. An unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date pickers, `Alert` for
delete/decline, share sheet, `Linking` for `sms:` and `tel:`. Android uses Material Symbols via `@foundry/icons`.

**Localization / RTL / dynamic-type checks:** Currency via `Intl.NumberFormat`; comma-decimal input accepted. Odometer
unit is a user setting. State words never truncate at large text; the three-state control wraps to a labelled list.

**Usability targets:** A 10-system inspection with two Fix items priced is done in under 4 minutes. Customer decision
on a line is recorded in under 15 seconds. Totals match a hand total to the cent. With 300 open/historical vehicles, a
vehicle is found by plate, VIN, customer, number or one tap on Awaiting decision in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No repair-quality, safety or roadworthiness claims and
no auto-grading. (2) No licensed labor times, part numbers or OEM data. (3) No colour-only state; no e-signature or
"binding" claims.

**Differences from closest apps (four of six dimensions):** vs CabQuote: _hierarchy_ (state rail and awaiting-decision
badge vs money-owed figures), _composition_ (one vertical inspection surface vs a line builder), _typography_ (heavy
state words vs tabular totals), _interaction_ (three-state thumb control vs price-book chips). Competitors (shop
management suites) lead with scheduling and parts ordering; LiftSheet leads with the inspection.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home board counters
became filters, header search added and empty state designed; pure `filterSummaries` tested. Device review by five
target users remains pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 300 vehicles, 1,200 inspections
and 6,000 estimate lines. Flow: open the app, start an inspection, grade ten systems, price two Fix items, make the PDF.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 230,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 150,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 280,
    "downloadMiB": 45
  }
}
```
