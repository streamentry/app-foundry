# Pricerung: product-specific design brief

2026-12-23, launch-factory draft. Assumptions until five target users are observed.

**Audience / accessibility needs:** Owner-operators and chefs, often standing, in glare or a dim store room, with one free hand. Large figures, 48pt targets, text scaling, no meaning by color alone.

**One job the first screen must accomplish:** Show the lowest usable-unit price for each item, and which prices are too old to trust.

**Current alternative, point of improvement:** A spreadsheet or calculator beside the invoices. See `BRIEF.md`. Competitor captures: not taken.

**Design thesis:** *A ladder drawn to scale.* Suppliers hang on one rail with the cheapest at the top. The drop to the next rung is proportional to the price difference, so a near tie looks like a near tie. Every item uses the same scale, up to 25%; a ladder with a wider gap is squeezed to fit. The proportional ladder should endure; colors and type may change.

**Hierarchy / flow:** 1. Price book: item, mini ladder, winner, unit price. 2. Item: full ladder, "per lb" or "for 12 lb", amount needed. 3. Price sheet: supplier, pack as printed, case price, usable share, with the result live above Save. 4. Order: whole cases by supplier, total, and the saving against buying everything from one supplier.

**Unconventional choice:** The pack is typed as printed (`6/5 lb`) and echoed back in words. Text with two common readings (`9/1/2 gal`, `1,250 kg`) is refused with the fix, because a wrong pack corrupts every later number.

**Typography:** Avenir Next Condensed Bold (iOS) and the system condensed face (Android) for figures, like print on a carton. System sans for the rest. No font files. Text follows the phone's text size to at least twice its own and stops at 40 pt, figures at 56 pt, so the order of importance holds; at the accessibility sizes rows stack and Save waits for the keyboard to close (`src/domain/growth.ts`).

**Palettes:** Warm paper, black print; green only for the lowest rung, rust only for old or risen prices. Values in `src/ui/palette.ts`; `tests/palette.test.mjs` holds every text pair to 4.5:1 in both themes.

**Shape / density:** 2pt black edges, 5pt corners, no shadows.

**Icons and controls:** `@foundry/icons`, semibold. Settings, order, edit, delete and share are icon-only with spoken labels. One solid black button per screen.

**Art direction:** Original vector icon (`assets/icon.svg`): a ladder with a green top rung. No photographs or generated art.

**Motion:** System transitions only, so reduced motion needs no alternative.

**States:** Empty book, no prices, old price, risen price, tie, need that flips the answer, no supplier with everything, unreadable item (kept on disk and counted), failed save (refused with an alert, so the screen always shows what is saved), unreadable book (nothing is overwritten until the owner starts a new one).

**Return nudges.** Off until the owner accepts an offer shown after the first two-supplier comparison. Voice: a dry, observant buyer; no exclamation marks.
- *Old winner:* the lowest price has not been confirmed for the chosen number of days. "Check the case, not just the price. Chicken thighs from Harbor Provisions: packs shrink more quietly than prices rise."
- *Near tie:* two suppliers within 2%. "Chicken thighs: barely apart. That is a phone call, not a gap." This is the unusual one: it gives the owner something to negotiate with.
- A tapped reminder over a half-filled form asks before leaving it. Nothing is shown while the app is open (one that falls due then is planned again), a shortened item name is given in full in the text, and opening the app clears what was delivered. Only one is ever pending. At least three days apart, the same reminder about the same item at most every 14 days, the two kinds taking turns when both are due, 8:00 to 20:00, nothing after 21 days of silence, paused after two ignored. A reminder that is already scheduled keeps its time while it is still true, so opening the app daily does not put it off. Copy is an agent draft: **human review pending**.

**Platform differences:** iOS form sheets; Android modals.

**Localization:** English only in 1.0. Other languages and RTL are not done.

**Usability targets:** First comparison (one item, two prices) under 90 seconds unaided. Correct supplier named in 5 of 5 whole-case tasks. Not yet measured.

**Anti-patterns:** (1) No guessing at ambiguous packs. (2) No "you saved" claim without a supplier that carries every item. (3) No dashboard of charts.

**Usage statistics and privacy:** `<TelemetryProvider>` wraps the root in `app/_layout.tsx`; the switch is in Settings, About. One extra coarse event, `feature_used`, with `price_saved` or `order_shared`. No names, prices or packs.

**Design-review evidence:** see `QA.md`.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) and Pixel 6a. Dataset: 300 items, 4 prices each, 12 earlier prices per price. Flow: open, open an item, save a price.

```json
{
  "ios": { "coldStartP90Ms": 1400, "feedbackP95Ms": 80, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2000, "feedbackP95Ms": 120, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 45 }
}
```
