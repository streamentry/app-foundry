# PaintBid — product-specific design brief

Status: engineering-candidate brief, 2026-12-06. Statements are **assumptions** until five target users are observed.
Source: `docs/research/2026-12-06-opportunity-scoring.md` (rank 1, "Painter quoting"). Price in that file is an
unvalidated hypothesis; the app launches free.

**Audience / accessibility needs:** Solo painters and two-to-five person crews who measure a house in one walk and
must hand over a quote the same day. Paint on hands, a tape measure in one hand, a phone in the other, bright rooms and
bright driveways. Large numeric entry, answers readable at arm's length, no colour-only meaning.

**One job the first screen must accomplish:** Show open quotes (value, status) and start a new quote.

**Current alternative, point of improvement, and competitor screenshots:** A paper pad, a spreadsheet, or a
general invoicing app that knows nothing about walls, coats or coverage. PaintBid turns room dimensions into paintable
area, paint needed and a priced quote in about a minute. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _Measure it, then price it._ A quote is a list of rooms. Each room card leads
with one big figure, its paintable area, computed from length, width and height with openings deducted. Everything
priced flows from area × coats × the painter's own rate, with the formula one tap away. What should endure:
integer arithmetic, area as the unit of work, the painter's own numbers (no default rates, no coverage tables), and
acceptance as an honest record.

**Distinct content hierarchy / primary action flow:**

1. Home: quotes as cards: customer, address, total (large), status chip with icon and word. The header carries a
   Search and filter control: search matches quote number, customer, phone, address or room names; status chips filter
   All, Draft, Sent, Accepted, Declined or Void with a spoken selected state and a "Showing X of Y quotes" live count.
   Deleted-draft rows stay visible when unfiltered; an unmatched search shows an EmptyState with Clear filters. The
   New quote action stays available when the only rows are deleted drafts. Primary action: New quote.
2. Quote: customer name, phone, job address, currency, unit system (imperial ft or metric m, set once in Settings and
   shown per quote), optional discount (cents), optional tax rate (basis points, off by default). Room cards.
   Primary action: Add room. Total bar pinned to the bottom.
3. Room: name (editable starters: Living room, Bedroom, Kitchen, Bath, Hall, Exterior, Other; names only), length,
   width, height. Surfaces as toggles with a coats stepper each (1–4): Walls, Ceiling, Trim, Doors, Windows.
   - Dimensions are integer hundredths of the unit (ft or m). Area math in integer hundredths of unit², half-up once
     per surface: walls = round(2 × (L + W) × H ÷ 100) minus openings; ceiling = round(L × W ÷ 100).
   - Openings (doors, windows) are lines with a count and an area per opening the user types; their total is deducted
     from wall area, floored at zero, shown as a deduction.
   - Trim is a linear length (user types it, or "use room perimeter"). Doors are a count.
   - Room checks (advisory, never block Save): a warning symbol in the `sent` ink plus one sentence under the live area
     when openings cover the whole wall, or when no surface is on in area mode.
   - Copy room (quiet button on a saved draft room): saves a copy of the saved room right after it, named "Bedroom 2",
     "Bedroom 3", and so on. Unsaved edits are never copied; the painter is asked first.
   - Leaving the room sheet with unsaved changes asks "Discard changes?"; leaving unchanged, saving or deleting does not.
   - After a save or copy, screen readers hear the room, its paintable area and the new quote total.
4. Rates: per surface kind the user sets a price per unit² per coat (walls, ceiling), per linear unit (trim), per door
   (each). Stored as integer cents. Optional labor-hours mode: minutes × hourly rate instead. No default rates.
5. Paint needed: each room's coat-area ÷ the painter's coverage (unit² per container, typed once per product) rounded
   up to whole containers, with container price → material cost. Material is its own line with markup in basis points
   (optional). No built-in coverage values; coverage and price are entered by the user.
6. Totals: rooms subtotal, materials, discount, tax, total. Formula visible on tap for every figure. Math is
   round-half-up once per line.
7. Status machine: DRAFT → SENT → ACCEPTED or DECLINED. Any non-accepted quote can be VOID with a reason. ACCEPTED
   needs an acceptance record: name, date, method (in person, text, email, phone, other), note. Label:
   "Acceptance record — not an electronic signature". Accepted quotes are read-only; changes are a new quote
   (duplicate action). Quote numbers PB-0001 style, assigned at creation, never reused, a deleted draft's number is
   skipped and the gap shown.
8. Share: PDF quote (rooms, areas, lines, totals, terms) via the share sheet; a text summary via `sms:`.
9. Settings: business name, phone, address, quote prefix, terms line, currency, unit system, default coats, CSV export,
   JSON backup and restore, delete all data (confirmed twice), privacy and support links, one-line scope note.

**Typography / type scales / number treatment:** System sans, tabular figures for money and areas. Quote total 34pt
semibold. Room paintable area 28pt. Micro labels 12pt uppercase with letter spacing.

**Semantic light + dark palettes:** Drop-cloth canvas and deep teal ink (workers verify every pair at ≥ 4.5:1 and
adjust minimally).

- Light: canvas `#F4F1EA`, panel `#FFFFFF`, well `#E8E4DA`, ink `#1B1A17`, muted `#57534A`, rule `#D8D3C6`,
  accent `#1F5F7A`, accepted `#1E6B3A`, sent `#8A5A00`, declined `#AE2328`, void `#5E6670`, onAccent `#FFFFFF`.
- Dark: canvas `#12110F`, panel `#1B1A17`, well `#26241F`, ink `#F1EEE6`, muted `#B3AE9F`, rule `#38352D`,
  accent `#8CCBE3`, accepted `#7FD19A`, sent `#F0C070`, declined `#FF9C9C`, void `#A8B0B8`, onAccent `#08202B`.

**Shape / spacing / density:** Room cards 14pt radius with a bold area figure and a thin proportion bar of walls /
ceiling / trim share of the room's price. Rows 56pt minimum. Pinned total bar, hard 1pt top rule, no shadow.

**Art direction, image roles, and sources:** No photography. A room pictogram (a drawn box with wall/ceiling shading from
Views) anchors each room card. Empty states use `@foundry/icons` symbols. App icon: an original paint roller stroke
leaving a stepped band (SVG in-repo).

**Motion and reduced-motion equivalent:** The area figure counts to its new value over 160ms when a dimension changes;
steppers spring 120ms. With reduced motion values swap instantly. Success haptic on saving an acceptance record.

**First run, empty, loading, success, offline, error and recovery states:** First run: business name and unit system.
Empty home: roller symbol, "No quotes yet", New quote. Quote with no rooms: room symbol, "No rooms yet", Add room.
No network states. Strict decimal parse rejects bad input. An unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for
void/decline/delete, share sheet for PDF, `Linking` for `sms:` and `tel:`. Material Symbols on Android via
`@foundry/icons`.

**Localization / RTL / dynamic-type checks:** `Intl.NumberFormat` with the business currency; comma-decimal input
accepted (display follows device separator; storage/CSV use "."). Areas and money never truncate; the total bar grows
at large text sizes. Use `start`/`end`.

**Usability targets:** A four-room quote is measured, priced and shared as PDF in under 3 minutes. Every total matches
a hand total to the cent. A change of one dimension updates area and total with visible feedback in under 100ms. A
quote among 300 is found by customer, number, address or room name in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No coverage tables, labor rates, regional price data or
default tax. (2) No AI estimating, photo-measuring or LiDAR claims. (3) No e-signature, "binding" or licensing claims; no
payment collection.

**Differences from closest apps (four of six dimensions):** vs CabQuote: _hierarchy_ (room area figure vs money owed),
_composition_ (room cards from measurements vs price-book chips), _interaction_ (dimension steppers and surface toggles vs
chips), _imagery_ (room pictogram vs domain symbol). vs BidWalk: area-driven painting vs allowance-driven remodel.

**Date, owner and design-review evidence:** 2026-12-06, App Foundry agent draft. 2026-12-16: home search/filter
added with a pure `filterQuotes` domain test; screenshot and five-user review still pending. 2026-12-18: room checks,
Copy room, unsaved-changes guard and spoken save confirmation (pure tests for each); store screenshots from a demo-seed
simulator build.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 300 quotes, 1,500 rooms. Flow: open
the app, start a quote, add four rooms, share the PDF.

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
