# Coreturn: product brief

Queue entry: rank 81, Q26-A22, "Parts core return tracker". Written 2026-12-25 by the launch-factory run of 00:30,
before any code. Status: **demand not validated**. Built under the owner's request for one new product per run; no
field test was done first. "Coreturn" is a working name, checked with one web search on 2026-12-25 (no product of
that name found; not a trademark search; the Shopify app "CoreBack" has a similar name).

## User and job

- **User:** a mobile mechanic or the owner of a one- or two-bay repair shop who buys remanufactured parts
  (alternators, starters, brake calipers, batteries, steering racks, turbos, A/C compressors) at several parts
  counters and has no shop-management system.
- **Job:** every such part carries a core charge, a deposit the supplier refunds when the old part comes back in
  the box within the supplier's return window. The user wants to know, at any moment, how much money is out on
  cores, which old parts are in the van and for which counter, which windows end soonest, and whether the credit
  for each returned core has actually arrived.
- **Today's workaround:** receipts in the door pocket, cores in a pile in the van, memory. A lapsed window or a
  credit that never appears on the statement is found late or never.
- **Search phrase (one, hypothesis, en-US):** `core return tracker`. Search volume: unknown.
- **Where it is used:** at the parts counter, at the van, at the end of the day. One hand, often dirty. No account,
  no signal needed.

## Competitors (pages read 2026-12-25 through web search; none installed or run)

Every comparison below is a hypothesis taken from the vendors' own pages.

| Product                               | Link                                                                              | What it does                                                                                                                        | Why it is comparable                                         | Price                             |
| ------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------- |
| Tekmetric (core tracking)             | https://support.tekmetric.com/hc/en-us/articles/360039834833                      | Shop-management system. A core on a repair order moves to "Refund Pending" and is marked complete when the vendor's credit arrives. | The same job, done well, inside a full shop system.          | Subscription; price not read      |
| Shopmonkey (track core returns)       | https://support.shopmonkey.io/hc/en-us/articles/38742907807636-Track-Core-Returns | Shop-management system. Core charge with amount, return status and reference on a part line.                                        | Same job inside a full shop system.                          | Subscription; price not read      |
| ALLDATA Manage Online (core tracking) | https://support.alldata.com/manage-online-article/core-charges                    | Shop-management system. Core amount stored on an inventory part and added to work documents.                                        | Same job inside a full shop system.                          | Subscription; price not read      |
| AutoCoreWorx                          | https://apps.shopify.com/autocoreworx                                             | Shopify app for parts sellers: logs cores coming back from customers, records inspection, says what to refund.                      | The seller's side of the same deposit. Needs a Shopify shop. | $49 a month (listing, 2026-12-25) |
| Receipts, a notebook or a spreadsheet | (none)                                                                            | The strongest free alternative.                                                                                                     | What a mobile mechanic uses today (assumption).              | Free                              |

Two searches on 2026-12-25 for a phone app that tracks core charges for the buyer ("parts core return tracker app
mechanic ... iPhone"; "core charge tracker app App Store mechanic ...") returned no App Store or Google Play listing
for this job: the App Store results were electric-car charging and battery-pack apps. That is two searches, not
proof that none exists.

## Recurring complaint

**Unknown.** No rival phone app exists to read reviews of, and no review of the shop systems' core features was
sampled. The problem statement (cores sit in the van past the window; credits are not checked against the
statement) is our assumption from how the deposit works.

## Our measurable advantage (hypothesis, not tested against anything)

1. **No shop system needed.** The job is done in the shop systems above, which cost a monthly subscription and
   want every repair order in them. A mobile mechanic gets the core part alone: free, no account, on the phone.
2. **One figure: money still out.** The first screen says how much is out on cores and how much of it is at risk
   (window ending within the user's warning period, or already past).
3. **A drop-off run.** Old parts in the van are grouped by supplier, so one stop at a counter returns everything
   due there, with the receipt numbers to hand.
4. **Credits are checked, not assumed.** A returned core stays open until the user confirms the credit. A text
   statement per supplier lists what was returned when and what is still unpaid, to show at the counter.
5. **Works offline.** Saved on the phone, text statement and CSV out, backup and restore.

Targets to measure on a phone (none measured yet): a core logged at the counter in under 15 seconds; the drop-off
list for one supplier reached in two touches from a cold start; no sum differs from a hand calculation.

## Standalone or suite

Standalone. Closest sibling: **Crateback** (a wholesaler's crates out to customers and back). Both follow a
returnable thing, so they must not look or work alike. The differences: Crateback's user hands out many identical
crates and counts balances per customer; Coreturn's user owes single, named old parts to suppliers, each with its
own deposit, receipt and deadline, and waits for money. Coreturn has no customers, no counts and no round; it has
deadlines, money and a three-step state per part. Other siblings (LiftSheet car inspection, Mileage Log, the food
trade apps) do not touch parts deposits. Before submission it must be looked at beside Crateback on a screen
(Apple guideline 4.3).

## Scope of 1.0

- A core: supplier, part name, optional vehicle or job note, core charge, purchase date, receipt or invoice
  number, return-by date (from the supplier's own window in days, set by the user per supplier, or typed).
- Three steps per core: **On the job** (old part not out yet), **In the van** (old part pulled, waiting to go
  back), **Returned** (handed over, with date and optional credit reference), then closed as **Credited** (amount
  received, may be less than charged) or **Lost** (window missed, core refused, or kept; with the reason).
- Home: money still out, money at risk, cores by step. Drop-off run by supplier. Awaiting-credit list by age.
- Suppliers: name, return window in days, note. History of closed cores with totals per supplier and per year.
- Text statement per supplier to share, CSV export, backup and restore.
- Any currency symbol; no tax handling. No legal, tax or accounting claims: the app records what the user typed.
- Local return nudges, review request, anonymous usage statistics as in every Foundry app. Free, no purchases.
- Not in 1.0: receipt photos, barcode scanning, customers and customer-side core charges, supplier catalogs or
  suggested core prices, multi-user sync.

## Stop condition

Stop and park if, on a phone, logging a core takes longer than writing it on the receipt, or if mechanics who try
it (five asked) do not log a second core within 30 days. Neither has been tested.

## Queue entries passed over in this run (all 2026-12-25, one or two web searches each)

- Rank 28, rental property maintenance log: several recent phone apps do this on the device without an account
  (Epitropos, TenantPad, UnitGuard, Rently for Landlord). No credible advantage.
- Rank 29, bee hive inspection log: crowded with offline, no-account logs (Combwise, Hivecard, Apiary, HiveLog,
  Keeper) beside BeePlus and HiveTracks. No credible advantage.
- Rank 32, espresso dial-in log: about 19 iPhone apps found. No credible advantage.
- Rank 34, home improvement cost tracker: My Home Budget, House Project Budget, BuildPenny and others. None.
- Ranks 45 and 56, keg deposit tracker and farm box packing list: the same user and adjacent task as Crateback
  and Furrowlot; they belong inside those apps, not in a new listing. No search was made for rank 45.
- Rank 59, inventory cycle count (Counto, Inventory Business, Count Genius); rank 62, damaged shipment report
  (Blimp, PalletProof, GoCanvas forms); rank 64, breaker panel directory (Breaker Box, PanelMap, Panel Tracker);
  rank 65, darkroom print log (Safelight, Darkroom Assistant, Analog Field Kit); rank 68, tool calibration
  register (Axiospec, Sensorcal, GageList): direct rivals exist, no credible advantage found.
- Rank 69, machine downtime tracker (Downtime Pro, Downtime Trace, Virox DownTime) and rank 74, forklift hour
  meter log (PreShift records meter readings; EquipHours not read): rivals exist; not looked at further.
- Not evaluated: the other "Explore concept" entries between ranks 2 and 80. Food-trade entries (2, 9, 17, 20, 33,
  38, 47) were left out because six food-trade apps from this task already wait for a screen check; entries 36,
  39, 46, 51, 52, 70, 72, 75 and 78 were not searched.
