# CabQuote — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Owner-operators of one to five trucks (plumbing, electrical, HVAC, handyman) who
quote in a driveway, often in gloves or sun, and send the paperwork from the cab. Large type, one-hand reach, high
contrast outdoors, and no typing where a tap will do.

**One job the first screen must accomplish:** Show what is owed to the user right now (open invoices, deposits
recorded) and start a new quote in one tap.

**Current alternative, point of improvement, and competitor screenshots:** Paper pads, text messages and spreadsheets;
or a field-service suite that is built for dispatchers. CabQuote builds a quote from the user's own price book in under
a minute, records a deposit, and turns an accepted quote into one numbered invoice. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _The truck-door clipboard._ The total is the hero: a large figure pinned to
the bottom of the quote, always visible, always reconciled to the line items. Everything else is a chip, a stepper or
a price-book tap. What should endure: integer cents, numbers that are never reused, an accepted quote that cannot
change underneath an invoice, and approval/deposit as honest records.

**Distinct content hierarchy / primary action flow:**

1. Home: three figures (To collect, Deposits held, This month's invoiced) over a short job list with status chips
   (Draft, Sent, Accepted, Invoiced, Paid). Primary action: New quote (customer picker or quick-add).
   With 1,500 quotes in the budget dataset, the title bar carries a Search and filter key (selected state while its
   panel or a filter is active). The panel searches quote number, customer name, title, job address, phone digits or
   email, and offers All plus every derived job status chip (including Part paid and Void) with a live
   "Showing X of Y jobs" count. The key closes and clears the query; Clear filters resets status and search. No matches
   shows an EmptyState with Clear filters while New quote stays available.
2. Quote: customer, job address, and a line builder. Add a line from the **price book** (tap a chip) or free text.
   Each line has quantity (stepper, hundredths), unit, unit price (cents) and a Labor/Parts/Fee kind. Subtotal,
   optional discount (cents), optional tax rate (basis points, user entered, off by default), total. The total bar is
   pinned to the bottom with the primary action Send quote (share sheet with PDF, or text via `sms:`).
3. Status machine: DRAFT → SENT → ACCEPTED or DECLINED; ACCEPTED → INVOICED. Any non-invoiced quote can be VOID with a
   reason. ACCEPTED needs an acceptance record: name, date, method (in person, text, email, phone, other), note.
   Label: "Acceptance record — not an electronic signature". An accepted quote is read-only; changes are a new quote.
4. Deposit: from an accepted quote, "Record deposit" takes amount (cents), date, method (cash, check, card
   elsewhere, transfer, other), note. It is a record only; the app never moves money. Deposits reduce the invoice
   balance.
5. Invoice: made from an accepted quote as an immutable snapshot. Number INV-0001 style, assigned at creation, never
   reused, per business. Balance = total − recorded deposits − recorded payments. Payments recorded the same way as
   deposits. Status: OPEN, PARTLY PAID, PAID, VOID (reason required). A void number stays visible.
6. Visit timer: a start/stop timer on a job writes a labor line in whole minutes; the user confirms the minutes before
   it is added. The timer survives app restart (stored start time). No background tracking.
7. Price book: items with name, kind, unit, price (cents). Seed is empty; offer five editable starter names with no
   prices ("Service call", "Hourly labor", "Material", "Disposal", "Trip fee"), clearly labelled as names only.
8. Settings: business name, phone, address, invoice prefix, default terms line, currency code (default USD), CSV
   export, JSON backup and restore, delete all data (confirmed twice), privacy and support links, one-line scope note.

**Typography / type scales / number treatment:** System sans, tabular figures everywhere money appears. Home figures
and the quote total are 34pt semibold; line amounts 17pt. Micro labels are 12pt uppercase with letter spacing.

**Semantic light + dark palettes:** Warm graphite and safety orange (workers verify every pair at ≥ 4.5:1 and adjust
minimally).

- Light: canvas `#F1F2F0`, panel `#FFFFFF`, well `#E4E6E3`, ink `#14181C`, muted `#4C555D`, rule `#D5D9DC`,
  accent `#A83F00`, paid `#1E6B3A`, owed `#8A5A00`, declined `#AE2328`, void `#5E6670`, onAccent `#FFFFFF`.
- Dark: canvas `#101417`, panel `#181D21`, well `#222A2F`, ink `#EEF1F2`, muted `#AAB3B9`, rule `#323B41`,
  accent `#FF9A57`, paid `#7FD19A`, owed `#F0C070`, declined `#FF9C9C`, void `#A8B0B8`, onAccent `#1B0F05`.

**Shape / spacing / density:** Medium density. 12pt panel radius, 8pt chips, the pinned total bar has a hard 1pt top
rule and no shadow. Rows are 56pt minimum. Status chips pair an icon and a word.

**Art direction, image roles, and sources:** No photography. A domain symbol anchors empty states (`doc.text`,
`wrench.adjustable`). The app icon is an original clipboard with a stepped total bar (SVG in-repo).

**Motion and reduced-motion equivalent:** The total figure counts to its new value over 160ms when a line changes.
With reduced motion it swaps instantly. Chips spring 120ms on selection (UI thread).

**First run, empty, loading, success, offline, error and recovery states:** First run: business name and invoice
prefix. Empty home: symbol, "No jobs yet", New quote. The app has no network states. A strict money parse rejects
bad input; an unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for
void/decline/delete, share sheet for PDF, `Linking` for `sms:` and `tel:`. Android uses Material Symbols via
`@foundry/icons`.

**Localization / RTL / dynamic-type checks:** `Intl.NumberFormat` with the business currency code; comma-decimal
regions accept a comma on input (display follows the device separator; storage and CSV use "."). Amounts never
truncate; the total bar grows at large text sizes.

**Usability targets:** A user builds a four-line quote from the price book and shares the PDF in under 60 seconds. An
accepted quote becomes an invoice in two taps. Every total matches a hand total to the cent. With 1,500 quotes, a
job is found by customer, quote number, title, address, phone or status in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No payment collection, "pay now" buttons or
e-signature/binding claims. (2) No reusing or editing an issued invoice number or its snapshot. (3) No AI, voice
agent or missed-call claims; no default tax rates.

**Differences from closest apps (four of six dimensions):** vs ChangeSlip: _hierarchy_ (pinned total bar and money-owed
home vs a contract ledger), _composition_ (price-book chips vs typed line items), _typography_ (tabular sans vs
typewriter mono), _shape_ (no slip metaphor, solid total bar). vs Folio prototype: it is a job tool, not a number log.
Competitors (field-service suites) lead with dispatch and scheduling; CabQuote leads with the total.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home job search and
derived-status filters added with pure `filterJobs` tests; simulator captures recorded in QA.md. Human review and
five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 200 customers, 1,500 quotes and
600 invoices. Flow: open the app, start a quote, add four price-book lines, accept it, make the invoice PDF.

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
