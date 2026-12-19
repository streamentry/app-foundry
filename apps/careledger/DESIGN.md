# CareLedger — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Adult children and partners who manage a parent's or spouse's medical paperwork at
the kitchen table, often tired, often older themselves, often interrupted. Large type that respects system scaling,
plain words instead of insurer jargon, high contrast, and nothing that depends on colour or on remembering where they
left off. Minimal identifiers by design: the care recipient is a first name or initials, never a member ID or SSN.

**One job the first screen must accomplish:** Show which bills need a decision next (a mismatch with the plan's
statement, an appeal date coming up) and add the bill that just arrived.

**Current alternative, point of improvement, and competitor screenshots:** A shoebox of envelopes, a spreadsheet, and
hold music. CareLedger puts each bill next to the plan's explanation of benefits (EOB) the user types in, shows the
difference in plain numbers, and walks an appeal as a checklist with a date the user sets. Competitor captures: TODO
(human).

**Design thesis and enduring principles:** _The paper trail._ Every bill is a horizontal track of stations: Received,
Statement matched, Decided, Closed. The home screen is a stage strip (count per station, tappable) above the bills
waiting at the earliest unfinished station. The user always sees where each piece of paper is in its journey. What
should endure: typed values only, integer cents, the user's own deadlines, and no advice.

**Distinct content hierarchy / primary action flow:**

1. Home: stage strip (Received n, Matched n, Appeal n, Closed n) with a dot track; below it "Next up" sorted by the
   nearest user-set date, then oldest received. Primary action: Add bill. When bills exist, a search field under the
   strip searches **every station** by provider, recipient first name, service/received/due/appeal date, billed/asked/
   share amount or state word; results sort by Next up, the section label reads "Search results: N", and no matches
   shows No matching bills with Clear search. Clearing returns to the selected station. This keeps the 1,200-bill
   budget reachable when the user does not remember which station holds a bill.
2. Bill: recipient (first name/initials), provider label, service date, received date, billed amount, amount the bill
   asks for (cents), due date (optional). Statement panel (EOB, typed): billed, plan allowed, plan paid, your share
   (cents). Mismatch = bill asks for − EOB your share. If > 0: "Bill asks $X more than the statement shows" with a
   warning symbol; if < 0 "Bill asks $X less"; 0 shows "Matches". The app never says the bill is wrong. Home rows carry
   the same result as a short chip ("$X more", "$X less", "Matches") with its symbol, so the bills to question stand out
   without opening them (2026-12-17).
3. Bill state machine: RECEIVED → MATCHED (statement entered) → PAY or QUESTION. PAY → PAID (payment record: date,
   amount, method; the app moves no money). QUESTION → APPEAL_PREP → APPEAL_SENT → DECIDED (OVERTURNED, PARTLY,
   UPHELD) → CLOSED. Any open state → VOID with a reason. The one-tap moves that cannot be taken back (Start appeal, Mark
   sent, Close bill) ask once in a native dialog; Plan to pay and Ask why stay one tap (2026-12-17). Paid, closed and void bills are read-only; corrections are a
   new note on the bill's history, never an edit.
4. Appeal checklist: editable starter steps with no legal content (Call and note reference number, Ask for itemized
   bill, Gather statement, Write letter, Send, Follow up). Appeal-by date is **entered by the user** ("you set this");
   days left = deadline − today in whole local days; ≤ 7 days shows the soon symbol and word.
5. Care expenses: date, category (transport, supplies, pharmacy, home help, other), amount (cents), paid by (first
   name), note. Month total = Σ amounts in that calendar month; per-payer totals shown, no split rules.
6. Tasks: title, due date, repeat (none, weekly, monthly; monthly on day 29–31 clamps to the month's last day), done.
7. Share: PDF bill summary (bill, statement, history, checklist); CSV of bills, expenses and tasks.
8. Settings: recipients (first names), currency code, JSON backup and restore (whole collection validated, oversized or
   malformed files rejected, nothing overwritten without confirmation), CSV export, delete all data (confirmed
   twice), privacy and support links, one-line scope note: "Your records only. Not medical, billing or legal advice."

**Typography / type scales / number treatment:** System sans; station labels 13pt semibold; bill amount 28pt with
tabular figures; mismatch sentence 17pt in ink with its status symbol. No all-caps for body copy. Dates on screen use the
device's medium format ("Dec 5, 2026") and months its long format ("December 2026"); stored values, CSV, PDF and backups
keep `YYYY-MM-DD` (2026-12-17).

**Semantic light + dark palettes:** Lilac-grey paper and plum (workers verify every pair at ≥ 4.5:1 and adjust
minimally).

- Light: canvas `#F3F0F5`, panel `#FFFFFF`, well `#E7E1EC`, ink `#1C1620`, muted `#574D5F`, rule `#D8D0DE`,
  accent `#6B3A7D`, onAccent `#FFFFFF`, settled `#1E6B3A`, waiting `#8A5A00`, question `#AE2328`, void `#5E6670`.
- Dark: canvas `#141016`, panel `#1D1820`, well `#28212C`, ink `#F1ECF4`, muted `#B6AABD`, rule `#3A3040`,
  accent `#D8B4EA`, onAccent `#2A1033`, settled `#7FD19A`, waiting `#F0C070`, question `#FF9C9C`, void `#A8B0B8`.

**Shape / spacing / density:** Low density. The stage strip is a 4-segment track with 12pt dots joined by a 2pt rule;
the current station is a filled dot plus a word. Panels 16pt radius; rows 64pt minimum; generous 24pt section gaps.

**Art direction, image roles, and sources:** No photography. Original pictograms: an envelope, a folded statement, a
stamped return. Icons: `receipt`, `document`, `checklist`, `calendar`, `money`, `person`, `warning`, `soon`, `done`.
App icon concept: a folded sheet whose fold line continues as a dotted track ending in a filled circle (no letters).

**Motion and reduced-motion equivalent:** Advancing a state slides the filled dot along the track over 180ms and fires
a success haptic. With reduced motion the dot jumps; the haptic stays. Screen readers hear the result once the move or
statement is saved ("Marked to pay", "Statement saved. Bill asks $X more than the statement shows").

**First run, empty, loading, success, offline, error and recovery states:** First run: add one recipient by first name
(skippable) and currency. Empty home: envelope symbol, "No bills yet", Add bill. Empty expenses and tasks follow the
same pattern. No network states exist. Strict money parse rejects bad input inline; an unreadable database offers
backup export before reset; a rejected restore names the first invalid record and changes nothing.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for void and
delete, share sheet for PDF/CSV. Android uses Material Symbols via `@foundry/icons`; iOS uses SF Symbols.

**Localization / RTL / dynamic-type checks:** Currency via `Intl.NumberFormat`; comma-decimal input accepted. The stage
track mirrors in RTL (Received starts at the leading edge). At the largest text sizes the strip becomes a vertical
labelled list.

**Usability targets:** A first-time user enters a bill and its statement and reads the mismatch in under 2 minutes.
Finding the next appeal date takes one glance at home. Totals match a hand total to the cent. With 1,200 bills, a
bill is found by provider, person, date or amount across all stations in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No medical, billing, insurance or legal advice, no
"you are overcharged", no HIPAA or compliance claims. (2) No bank linking, OCR, AI letters or sibling sharing. (3) No
member IDs, SSNs or diagnoses requested; no shipped appeal deadlines or payer rules.

**Differences from closest apps (four of six dimensions):** vs medication-checklist / elderly-routine: _hierarchy_
(paperwork stage strip vs daily checklist), _composition_ (horizontal journey tracks vs time-of-day rows),
_interaction_ (state advance with records vs tick-off), _imagery_ (envelope and statement vs pills and sun). vs
ChangeSlip/CabQuote: no pinned total bar or numbered slips; the hero is position in a journey, not a sum.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home cross-station bill
search added with pure `searchBills` tests; simulator captures recorded in QA.md. Human review and five-user timing
remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 3 recipients, 1,200 bills with
statements, 2,000 expenses and 400 tasks. Flow: open the app, add a bill, enter its statement, start an appeal
checklist, make the PDF.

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
