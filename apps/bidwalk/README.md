# BidWalk: room-by-room remodel estimates with client selections

Part of the trades cohort (`docs/research/2026-12-05-trades-cohort.md`, rank 4). A standalone Tini Apps product with its
own design brief (`DESIGN.md`), data model and store identity.

**Job:** walk a house with a client, price it room by room, track the client's selections against allowances, and end at
an accepted estimate.

**Who it is for (assumption, unobserved):** small residential remodelers who estimate on site and have to hold the
client to allowances for fixtures and finishes.

## Scope and disclaimer

BidWalk writes down what the user enters and adds it up in whole cents. It is **not** a legal, tax, licensing, lien,
permit or building-code tool and makes no claim about any of them. An acceptance is a **record** the user types in
(name, date, method, note). It is not an electronic signature and nothing is described as binding. Markup, contingency
and tax are the user's own rates; the app ships with none. It has no cost database and no labour-time tables. Change
orders after acceptance are out of scope here (they belong to ChangeSlip, which is named only in this file).

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.bidwalk`.
- **Free first.** No billing library, no gate, no paywall, no subscription copy (`AGENTS.md`, free-first policy). The
  trades report's target price of $69/month is an **unvalidated hypothesis** for a human to test after a few months of
  store analytics. It appears nowhere in the app or the store listing.
- Offline. No account, no notifications (so no permission prompts), no third-party analytics. Anonymous usage statistics go to our own server through `@foundry/telemetry` and can be turned off in Settings. `expo-print`
  makes the PDFs.

## Rules the code enforces (`src/domain/`)

- **Money:** integer cents. Quantity in hundredths, rates in basis points. Line total =
  round-half-up(quantity x unit cost / 100) through BigInt, once per line.
- **Totals:** subtotal = sum of lines. Markup = round-half-up(subtotal x bp / 10,000). Contingency is worked out on
  subtotal + markup, and tax on subtotal + markup + contingency, each rounded once. Every figure carries its formula.
- **Allowances:** a flagged line has an allowance amount (blank uses the line total). A selection records the chosen
  item, its actual price and a date. Overage = max(0, actual - allowance); underage is shown as a credit. Neither
  changes the bid total. Over-allowance amounts are shown beside the total as information.
- **Status machine:** `draft -> presented -> accepted | declined`; any bid that is not accepted `-> void` (reason
  required). Accepted needs an acceptance record. Rooms, lines and rates change only while a bid is draft or presented.
  Accepted is final; the repository re-checks every save against the stored bid.
- **Numbers are never reused.** A counter only increases. Deleting a draft stores a tombstone and the home list shows
  "BW-004 deleted draft". Backups are rejected if a number is used twice or the counter would reuse one.
- **Currency** is fixed once a bid has a line, so totals never mix currencies.
- **Backup:** a flat file (bids, rooms, lines, tombstones, counter, settings) validated whole (shapes, bounds, duplicate
  ids, links between records, status and record agreement, number rules, size caps) before one transaction replaces the
  data after user confirmation.
- **CSV:** one row per line; cells starting with `= + - @ tab CR` get a leading apostrophe; amounts are unsigned.
- **PDF HTML** escapes every interpolated string.

## Recent UX improvement (2026-12-16)

- Home now has **Search and filter**: search bid number, title, client, address or room names; filter All, Draft,
  Presented, Accepted, Declined, Void or **Over allowance** (selection overage > 0). Active key state, live
  "Showing X of Y bids" count, Clear and a defined No matching bids empty state. Pure `filterBidEntries` in
  `src/domain/workflow.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): remodeling suites lead with project management and can search job records,
  while a notebook/spreadsheet has no index; BidWalk keeps its room-by-room walk but now surfaces over-allowance bids
  and finds any bid by client, number, address or room without scrolling the 100-bid dataset.

## Interpretations of DESIGN.md (flagged for the human review)

- A room's left spine is amber while it has no lines, red while an allowance is over, and the accent green otherwise.
  The brief says "the room's category colour", but the palette defines no category colours and a line has many.
- Selections can still be recorded on an **accepted** bid, because they are records against the frozen allowances and do
  not change the total. Declined and void bids take nothing.
- A presented bid can still be edited (the owner may revise before the client answers). Accepted is the frozen state.

## Differences from existing apps

- **ChangeSlip:** hierarchy (rooms and allowance gauges, not a contract ledger), composition (room cards in walk order,
  not a project page), typography (serif room titles, not typewriter mono), imagery (room pictograms and a ring of
  priced rooms, not a slip stamp).
- **CabQuote:** a multi-room bid with allowances and selections, not a single-job quote.
- Remodeling suites lead with project management; BidWalk leads with the walk.

## Run

```sh
npm run ios -w @foundry/bidwalk          # native build
npm test -w @foundry/bidwalk             # domain + palette tests (Node, no device)
npm run typecheck -w @foundry/bidwalk
npx eslint apps/bidwalk
node scripts/check-pro-vertical-apps.mjs bidwalk
```

## Release status

Engineering candidate. Not device-tested, PNG icons not yet generated from `assets/*.svg`, no signed builds, no measured
performance budgets. See `QA.md`, `STORE-LISTING-DRAFT.md` and `docs/RELEASE.md`. Store submission needs explicit human
authorization.
