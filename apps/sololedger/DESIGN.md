# SoloLedger — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Sole traders and freelancers outside big-software habits (tutors, cleaners, market
sellers, small online shops) who must keep income and expenses and know how much VAT or GST they collected and paid
each quarter. They enter money on a phone at the end of a day. Fast numeric entry, readable figures at large text,
signs never shown by colour alone (words and +/− glyph positions handled by locale formatting).

**One job the first screen must accomplish:** Show this quarter's running position (income, expenses, tax collected
minus tax paid) and add the next entry.

**Current alternative, point of improvement, and competitor screenshots:** A paper cash book, a spreadsheet, or
accounting suites that assume bank feeds and a bookkeeper. SoloLedger is a cash book on the phone: one entry per
line, the user's own tax rates, quarter totals, and an open CSV the user owns. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *The adding-machine tape.* The main screen is one continuous paper tape,
newest at the bottom like a till roll, with a running balance in the right-hand column and a perforated tear line at
each quarter end carrying that quarter's subtotals. The tape scrolls; the current quarter's figures stay pinned at
the top. What should endure: integer cents, rates in basis points that the user set, one rounding per line, and
nothing filed or synced.

**Distinct content hierarchy / primary action flow:**
1. Tape: pinned quarter header (Income, Expenses, Tax position) over the tape; each line shows date, description,
   category glyph, amount with sign, and running balance. Primary action: Add entry (a keypad sheet).
2. Entry: date, kind (INCOME or EXPENSE), description (one line), category (user list with starters: sales, fees,
   supplies, travel, equipment, rent, phone, other), amount (cents), tax rate (pick from the user's saved rates; 0
   allowed), amount type: INCLUDES_TAX or EXCLUDES_TAX, payment method label, note.
   A new entry starts with the rate, amount type, category and payment method of the newest active entry of the same
   kind (a rate no longer saved falls back to No tax) and says "From your last income/expense"; amount, description,
   note and date never carry over, and edits and adjustments never pre-fill (2026-12-18).
3. Formulas, per line, rounding half-up once: if INCLUDES_TAX, tax = round(gross × bp / (10,000 + bp)) and net =
   gross − tax; if EXCLUDES_TAX, tax = round(net × bp / 10,000) and gross = net + tax. Quarter: income net Σ, expense
   net Σ, tax collected = Σ income tax, tax paid = Σ expense tax, tax position = collected − paid (labelled "collected
   minus paid, for your records"), profit before tax = income net − expense net. Running balance = Σ signed gross.
   The tax position always carries its direction as a symbol and words, never colour alone: chevron up "Collected
   more than paid", chevron down "Paid more than collected", scale "Collected equals paid" (2026-12-18).
4. Quarters: calendar quarters by default, or a user-set fiscal year start month (Q1 starts that month). Quarter
   states: OPEN → CLOSED (user marks it after their own filing; closed quarters' lines are read-only, corrections are
   new adjusting lines dated in an open quarter with a reference to the original). REOPEN requires a reason and is
   recorded.
5. Rates: the user creates named rates ("Standard 20 %" typed as 2000 bp shown as 20.00 %); none shipped. Changing a
   rate never alters past lines (each line stores its bp).
6. Entry states: ACTIVE or VOID (reason; voided lines stay on the tape struck through, excluded from totals).
6a. Repeat (2026-12-26): every entry screen has Repeat, which opens a new entry with the same kind, description,
   amount, category, tax and method, dated today and saying "Repeating E-0012". The note never carries over; a rate no
   longer saved falls back to No tax and a deleted category to the default. Nothing is saved until Save.
6b. Quarter screen (2026-12-26): a fiscal-year strip of four cells (Q1–Q4, profit before tax, a static bar scaled to the
   largest profit; the selected cell has a 2pt accent border and says "selected") under the status chip, and a "By
   category" list after the totals: net per category for active entries, income first, larger first, each row with the
   income or expense glyph and a spoken "Income, Sales" label. A deleted category shows as "Uncategorised".
7. Share: CSV (one row per line, all fields, formula-injection-safe, documented column order) and a PDF quarter
   summary.
8. Settings: business name, currency, fiscal start month, rates, categories, JSON backup and restore (whole
   collection validated; malformed or oversized rejected; no overwrite without confirmation), CSV export, delete all
   data (confirmed twice), privacy and support links, scope note: "A record of your entries. Not tax or accounting
   advice. Nothing is filed."

**Typography / type scales / number treatment:** Monospaced digits for the whole tape (`Menlo` iOS, `monospace`
Android) so columns align like a printout; descriptions in system sans 15pt. Pinned tax position 30pt tabular.
Negative amounts follow `Intl` accounting format and are also prefixed by the word Expense for screen readers.

**Semantic light + dark palettes:** Pale ledger green paper, black ink and a red margin rule (decorative only; workers
verify every pair at ≥ 4.5:1 and adjust minimally).
- Light: canvas `#F1F4EE`, panel `#FCFDF9`, well `#E3EADD`, ink `#161A16`, muted `#4B544A`, rule `#C9D6C3`,
  accent `#1F2A24`, onAccent `#FFFFFF`, income `#1E6B3A`, expense `#8A3B12`, taxDue `#8A5A00`, void `#5E6670`,
  marginRule `#C4473A` (non-text).
- Dark: canvas `#0F130F`, panel `#171C17`, well `#212820`, ink `#ECF1E8`, muted `#A9B5A5`, rule `#2F392D`,
  accent `#EBD9A6`, onAccent `#221A05`, income `#7FD19A`, expense `#FFB38A`, taxDue `#F0C070`, void `#A8B0B8`,
  marginRule `#8C3A30` (non-text).

**Shape / spacing / density:** High density: 44pt tape lines with 1pt rules, no cards, no radius on the tape; the
quarter tear line is a zigzag edge. The keypad sheet has 64pt keys and a 12pt radius.

**Art direction, image roles, and sources:** No photography, no coins or currency symbols as decoration. Icons:
`receipt`, `money`, `addCircle`, `tag`, `calendar`, `exportTable`, `locked` (closed quarter), `undo`, `history`.
App icon concept: a curling strip of paper with three ruled lines and a zigzag torn bottom edge (no numerals or
letters).

**Motion and reduced-motion equivalent:** Saving an entry feeds the tape up one line over 140ms like a till roll, and
the pinned figures count to their new values over 160ms. Reduced motion: instant.

**First run, empty, loading, success, offline, error and recovery states:** First run: currency and fiscal start
month, then "Add your first tax rate" (skippable; 0 % is always available). Empty tape: receipt symbol, "No entries
yet", Add entry. No network states. Strict money parse; bp over 10,000 rejected. Leaving a changed entry form asks "Discard changes?" (Keep editing / Discard); a
save or an unchanged form closes without asking. After a save, VoiceOver and TalkBack announce the result
("Expense saved, …, tax …"). Unreadable database offers backup
export before reset.

**Store screenshots (2026-12-26):** a Release simulator build with `EXPO_PUBLIC_DEMO_SEED=1` shows a fictional
piano teacher's tape (`src/demoData.ts`: last quarter closed, this quarter open with a void and an adjustment) and opens
the screen named by `-DemoRoute` (`store/shots.json`). Store builds never set the variable.

**Platform differences and native components:** Native stack, custom keypad sheet (decimal key follows locale),
OS date picker, `Alert` for void, close quarter and delete, share sheet. Android uses Material Symbols via
`@foundry/icons`.

**Localization / RTL / dynamic-type checks:** `Intl.NumberFormat` with currency and accounting sign; comma-decimal
input accepted, storage and CSV use "." and integer cents. Running balance column moves to the leading side in RTL.
At large text the tape drops to two lines per entry with the balance below.

**Usability targets:** An entry is added in under 15 seconds. A user reads their quarter's tax position at launch with
no taps. Every quarter total matches a hand total to the cent.

**Three design anti-patterns / explicit do-not-copy list:** (1) No filing, "MTD", "HMRC/IRS/ATO ready" or compliance
claims; no shipped VAT/GST rates. (2) No bank feeds, WhatsApp/SMS capture, OCR or sync. (3) No editing closed
quarters in place or hiding voided lines.

**Differences from closest apps (four of six dimensions):** vs CabQuote/ChangeSlip: *composition* (one continuous tape
with tear lines vs documents and slips), *hierarchy* (pinned quarter position vs money owed or contract sum),
*typography* (all-mono tape vs tabular sans), *shape* (zero-radius dense lines). vs Folio prototype and
family-budget-envelopes: it records taxable trade entries, not invoice numbers or envelopes.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 5 years, 12,000 entries, 6 rates
and 20 categories. Flow: open the app, add three entries with different rates, close a quarter, export CSV and the
quarter PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
