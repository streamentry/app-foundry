# PitchSquare — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Small roofing contractors and estimators who measure a roof (tape, laser or
aerial report) and need a priced estimate before leaving the driveway. They read measurements off a notepad or
report and type them in. They need clear numeric entry and a summary that can be shown to a homeowner.

**One job the first screen must accomplish:** Open or start a roof job, and see each job's total squares and estimate
total.

**Current alternative, point of improvement, and competitor screenshots:** A spreadsheet or calculator plus a paper
estimate, or aerial-measurement subscriptions. PitchSquare converts plane footprints and pitch into true sloped area,
squares, waste, bundles and linear trim. It then prices them from the contractor's own price list and produces a PDF.
Competitor captures: TODO (human).

**Design thesis and enduring principles:** *Drafting table.* The measurement sheet looks like a takeoff: each roof
plane is a row with a small pitch triangle glyph drawn with views, and the totals sit in a ruled summary block.
What should endure is visible geometry (pitch factor shown), the contractor's own prices, and integer-cent money.

**Distinct content hierarchy / primary action flow:**
1. Home: jobs (client, address, date) with squares and total, plus a New job action.
2. Job (two segments): **Measure** and **Estimate**.
   - Measure: planes list. Each plane has a name, a footprint length × width in feet and inches (or metres), and a
     pitch as rise in 12 (0–24) with a "flat" option. Computed per plane: slope factor = √(rise² + 144) / 12, sloped
     area = footprint × factor. Linear inputs at job level: eaves, rakes, ridges, hips, valleys (feet). Waste % (user
     default 10%, editable per job).
     Totals: sloped area (sq ft), squares = area / 100, squares with waste, bundles = ⌈squares with waste × bundles
     per square⌉ (default 3, editable), starter = eaves + rakes, ridge cap = ridges + hips.
   - Estimate: line items from the price list. Each item has a unit (per square, per bundle, per linear foot, each,
     lump sum) and an integer-cent price. The quantity is auto-filled from the measured totals where the unit
     matches, and the user can override it. Subtotal, tax % (in basis points) and total, all in integer cents with
     banker's-safe rounding documented (half-up to the cent).
3. Price list (settings): user items. A starter list of names (shingles, underlayment, drip edge, ridge cap, starter,
   ice and water barrier, tear-off labour, install labour) is provided with **no prices**.
4. PDF: an estimate for the client, with the measurements summary and line items, an "Estimate, not an invoice"
   footer, and a validity in days.

Store lengths in integer tenths of an inch (so metric entries round-trip exactly), pitch as an integer rise, money in integer cents and rates in basis points.

**Typography / type scales / number treatment:** Serif display for job titles (`Charter` on iOS, `serif` on
Android) paired with system sans for data. All numbers are tabular. Totals are 32pt.

**Semantic light + dark palettes:** Blueprint paper.
- Light: canvas `#F3EFE6`, panel `#FFFDF8`, well `#E7E0D2`, ink `#1E2A33`, muted `#4E5A63`, rule `#CDC4B3`,
  accent `#2F5D7C`, total `#1E2A33`, warn `#8A4B00`, onAccent `#FFFFFF`.
- Dark: canvas `#10161B`, panel `#18212A`, well `#202C36`, ink `#ECE6DA`, muted `#AEB8C0`, rule `#33414D`,
  accent `#8EC0E4`, total `#ECE6DA`, warn `#FFB870`, onAccent `#0A1824`.

**Shape / spacing / density:** Ruled rows, 4pt corners and a medium density of takeoff rows. The summary block has a
double rule on top.

**Art direction, image roles, and sources:** A pitch triangle glyph is drawn with views at the plane's actual
rise/run ratio. The icon is an original roof-ridge-over-square-grid mark (SVG in-repo).

**Motion and reduced-motion equivalent:** Totals count without animation, because numbers must be instantly exact.
The segment switch uses the native transition.

**First run, empty, loading, success, offline, error and recovery states:** The empty state is "Start a roof job". An
estimate without prices shows "Add prices in your price list" with a link. Invalid dimensions are flagged inline. A
job with zero planes shows guidance.

**Platform differences and native components:** iOS segmented control and Android tabs, a numeric keypad, the share
sheet for the PDF and `Alert` for deletes.

**Localization / RTL / dynamic-type checks:** An imperial/metric setting per job, displayed with locale grouping.
Large text wraps plane rows into two lines.

**Usability targets:** An estimator enters 6 planes and 5 linear measures and shares a priced PDF in under 5 minutes.
Squares match a hand calculation to 0.01.

**Three design anti-patterns / explicit do-not-copy list:** (1) No claims of aerial or AR measurement accuracy, since
the app measures nothing itself. (2) No bundled supplier prices. (3) No floating-point money.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 400 jobs, with 30 planes on the
largest job. Flow: open the app, open a job, edit a plane, make the PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
