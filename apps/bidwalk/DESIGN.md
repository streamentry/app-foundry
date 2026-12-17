# BidWalk — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Small residential remodelers who walk a house with a client, estimate the work
room by room, and then have to hold the client to allowances for fixtures and finishes. They stand, talk and write
with one hand; they need to see which rooms are priced and how much allowance is left.

**One job the first screen must accomplish:** Show each bid's total and how much of it is still unpriced, and add the
next room.

**Current alternative, point of improvement, and competitor screenshots:** A spreadsheet and a notebook, or a
construction suite that costs several hundred a month. BidWalk keeps a bid as rooms of line items, tracks client
selections against allowances, and ends at an accepted estimate. Change orders after acceptance belong to ChangeSlip.
Competitor captures: TODO (human).

**Design thesis and enduring principles:** _The walk-through._ A bid is a house you walk through: a list of room
cards, each with its own subtotal and a small gauge of how much of its allowances has been used. What should endure:
integer cents, rounding once per line with the formula visible, selections that show the overage in plain numbers,
and an accepted estimate that is frozen.

**Distinct content hierarchy / primary action flow:**

1. Home: bids as cards with the bid total (large), a progress ring of rooms priced out of rooms, and the status
   (Draft, Presented, Accepted, Declined). Primary action: New bid. The header carries a Search and filter key
   (selected while its panel or a filter is active): search bid number, title, client, address or room names; chips
   filter All, Draft, Presented, Accepted, Declined, Void or **Over allowance** (bids with client selections above
   their allowances). A live "Showing X of Y bids" count, Clear action and No matching bids empty state keep the
   100-bid performance dataset reachable without scrolling; deleted-draft rows hide only while filtering.
2. Bid: client, address, currency, markup and contingency (basis points each, user entered, optional), tax rate (basis
   points, optional, off by default). Room cards in walk order, reordered with move-up and move-down icon buttons. Primary action: Add room.
3. Room: name from editable starters (Kitchen, Bath, Bedroom, Living, Exterior, Basement, Other) and line items:
   description, category (demo, framing, electrical, plumbing, finish, fixtures, other), qty (hundredths), unit, unit
   cost (cents), allowance toggle. Line total = round-half-up(qty × cost / 100). Room subtotal = Σ lines.
4. Allowances and selections: a line flagged **allowance** has an allowance amount. The client's **selection** records
   the chosen item, its actual price and the date. Overage = max(0, actual − allowance); underage is shown as credit
   but does not change the bid total until accepted terms say so (a user note). A gauge bar shows actual vs allowance
   with a label in words ("Over by $240.00").
5. Totals: subtotal, markup = round-half-up(subtotal × bp / 10000), contingency likewise on subtotal + markup,
   tax likewise if set, total. Every figure shows its formula on tap.
6. Status machine: DRAFT → PRESENTED → ACCEPTED or DECLINED. Any non-accepted bid can be VOID with a reason. ACCEPTED
   needs an acceptance record: name, date, method (in person, email, text, phone, other), note. Label: "Acceptance
   record — not an electronic signature". An accepted bid is read-only; the app says changes after acceptance are
   tracked as change orders elsewhere (ChangeSlip is named only in README, not in-app promotion).
7. Share: PDF bid (rooms, lines, allowances, totals) and a PDF selections sheet. CSV export of all lines.
8. Settings: business name and contact, default markup/contingency, CSV export, JSON backup and restore, delete all
   data (confirmed twice), privacy and support links, one-line scope note.

**Typography / type scales / number treatment:** A serif (`Georgia` iOS, `serif` Android) for room names and bid
titles, system sans for lines, tabular figures for money. Bid total is 36pt.

**Semantic light + dark palettes:** Sage paper and forest green (workers verify every pair at ≥ 4.5:1 and adjust
minimally).

- Light: canvas `#EFF2EC`, panel `#FAFBF8`, well `#E0E6DA`, ink `#172018`, muted `#4A5648`, rule `#CBD3C4`,
  accent `#2D6A4F`, within `#1E6B3A`, over `#AE2328`, pending `#8A5A00`, void `#5E6670`, onAccent `#FFFFFF`.
- Dark: canvas `#101511`, panel `#171D18`, well `#212A22`, ink `#EAF0E8`, muted `#A8B5A5`, rule `#303A31`,
  accent `#8FD2AE`, within `#7FD19A`, over `#FF9C9C`, pending `#F0C070`, void `#A8B0B8`, onAccent `#0B1A10`.

**Shape / spacing / density:** Room cards with 16pt radius and a left spine in the room's category colour, generous
vertical rhythm between rooms, dense inside a room. Gauges are 8pt tall rounded bars with a word label.

**Art direction, image roles, and sources:** No photographs. Each room has an original line pictogram. The app icon is
an original door frame with a measuring tape arc (SVG in-repo).

**Motion and reduced-motion equivalent:** Gauges fill over 200ms when a selection is saved; reordering rooms slides the
card 140ms. With reduced motion, gauges and moves are instant.

**First run, empty, loading, success, offline, error and recovery states:** First run: business name. Empty home:
house symbol, "No bids yet", New bid. A bid with no rooms: door symbol, "No rooms yet", Add room. No network states.
Strict money parse; an unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for
void/decline/delete, share sheet. Android uses Material Symbols via `@foundry/icons`.

**Localization / RTL / dynamic-type checks:** Currency via `Intl.NumberFormat`; comma-decimal input accepted. Room
card spine uses `start`. Gauge label wraps below the bar at large text.

**Usability targets:** A user prices a four-room bid with twelve lines in under 6 minutes. A selection that exceeds
its allowance shows the overage immediately and in words. Totals match a hand total to the cent. With 100 bids, a bid
is found by client, number, address, room or Over allowance in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No lien, licensing, permit, code or legal claims and
no e-signature/"binding" claims. (2) No change orders or post-acceptance edits in this app. (3) No default markup,
contingency or tax rates, and no copied cost-database data.

**Differences from closest apps (four of six dimensions):** vs ChangeSlip: _hierarchy_ (rooms and allowance gauges vs a
contract ledger), _composition_ (room cards in walk order vs a project page), _typography_ (serif room titles vs
typewriter mono), _imagery_ (room pictograms vs a slip stamp). vs CabQuote: a multi-room bid with allowances, not a
single-job quote. Competitors (remodeling suites) lead with project management; BidWalk leads with the walk.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home bid search/status/
over-allowance filters added with pure `filterBidEntries` tests; simulator light/dark captures recorded in QA.md.
Human review and five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 100 bids, 800 rooms and 8,000
lines. Flow: open the app, open a bid, add a room with five lines, record a selection, make the PDF.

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
