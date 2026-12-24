# Crateback: product brief

Queue entry: rank 42, Q26-A11, "Returnable crate tracker". Written 2026-12-24 before any code.
Status: **demand not validated**. Built by the scheduled launch-factory task under the owner's request for one
new product per run; no field test was done first. "Crateback" is a working name, checked with one web search
(no product of that name found; not a trademark search).

## User and job

- **User:** the owner or driver of a small wholesaler that delivers in its own returnable containers: a dairy,
  bakery, produce or drinks round with roughly 10 to 150 customers.
- **Job:** at each door, write down how many crates went out and how many came back, so that at any moment they
  can say who holds how many, since when, and send that customer a statement.
- **Today's workaround:** a column on the paper delivery note, a spreadsheet filled in at night, or memory.
- **Search phrase (hypothesis, en-US):** `returnable crate tracker`. Search volume: unknown.

## Competitors read on 2026-12-24

Listings only. None was installed or run, so every comparison below is a hypothesis.

| Product                              | Link                                                      | What it is                                                                                                          | Price                              | Notes                                                                                            |
| ------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| Returnly – Manage Returnables        | https://apps.apple.com/us/app/id6746839285                | iPhone and iPad app: customers, container types, deposit prices, deliveries, delivery notes, deposits paid and owed | Free                               | Version 1.0.1 of 2025-06-11, iOS 17+, no ratings shown. Closest rival. Not found on Google Play. |
| Viera Asset Tracking                 | https://apps.shopify.com/viera-returnable-assets-ledger   | Shopify app: per-customer ledger, due dates, deposits at checkout                                                   | Free tier, then $19 to $29 a month | Launched 2026-11-04, 0 reviews. Needs a Shopify shop.                                            |
| TrackOnline                          | https://trackonline.com/                                  | Web platform with a mobile app for pooled packaging                                                                 | Not published                      | Built for pooling networks, not a one-van round.                                                 |
| Odoo deposit modules                 | https://apps.odoo.com/apps/modules/19.0/star_deposit_core | ERP add-on with a container ledger per customer                                                                     | Paid module, needs Odoo            | Back office, no door-side entry.                                                                 |
| Paper delivery note or a spreadsheet | (none)                                                    | The strongest free alternative                                                                                      | Free                               | Works until someone asks for a balance.                                                          |

Google Play search for "returnable crate tracker" on 2026-12-24 showed storage-box and collection apps, none for
customer crate balances.

**Recurring complaint:** unknown. No rival shows ratings or reviews, so no complaint could be sampled. The
problem statement (crates drift because handovers are not written down at the door) is our assumption.

## Our measurable advantage (hypothesis)

1. **Door-side speed:** from the round list, a stop is booked in 8 touches or fewer when up to six crates move in total, or when the drop repeats the last delivery and up to five crates come back
   (counted by `touchesToBook` and its tests, not on a phone). Larger or changed counts take more: 12 out, 10 back,
   6 out and 4 back take 16. The customer's new balance is shown before saving. The target of under 15 seconds,
   and the figures for Returnly and paper, are not measured.
2. **Age of the oldest crate:** returns come off the oldest deliveries first, so the list can say "14 crates,
   oldest out 52 days". Viera's listing mentions due dates
   and overdue items, so rivals do cover lateness; what we have not seen in a listing is an age worked out from the
   deliveries themselves, with no due date to set.
3. **A statement the customer can read:** opening count, out, back, lost and closing count for a period, shared
   as plain text, plus CSV and a full backup. Notes stay out of the text. No account, works with no signal, on Android as well.

4. **A slip for one stop:** customer, day, what went out, came back and was lost, and what is held after it, sent as
   plain text from the door.

Where we are weaker: Returnly's listing shows delivery notes and deposit money paid and owed. Our slip is plain text,
not a numbered or signed document and not a PDF, and Crateback shows a reference value only and takes no payments.
Viera and Odoo connect to an order system; Crateback does not. Returnly and Viera are on the market; Crateback is not.

## Standalone or part of another app

Standalone. No Foundry app keeps a per-customer balance of counted items. ColdHold, Shelfdue, Furrowlot and
Hatchpar are kitchen, shop and farm records with different users and screens. Queue rank 45 (keg deposit
tracker) overlaps: kegs can be a crate type here, so that entry should be judged as a mode of this app before
it gets its own.

## Not in scope

Payments, deposit invoices, accounts, sync between phones, barcode or QR scanning, route planning.

## Stop condition

Stop and park the app if any of these holds: five wholesalers shown the app all prefer their delivery note; the
door-side task cannot be done in 15 seconds on a small phone; or, 60 days after a release, fewer than 20 devices
book a stop in a second week (from the anonymous usage statistics).

## Queue entries passed over on the way to rank 42

| Rank                       | Entry                                                   | Why not now                                                                                                                                                                                                                              |
| -------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 27, 30, 31, 35, 37, 40, 41 | (existing projects)                                     | Each already has a folder under `apps/ideas`.                                                                                                                                                                                            |
| 28                         | Rental property maintenance log                         | TenantPad (https://apps.apple.com/us/app/id6760184545, $0.99) and Epitropos (https://apps.apple.com/us/app/epitropos/id6757116610) already do this offline with no account, with costs, contractors, CSV and backup. No advantage found. |
| 29                         | Bee hive inspection log                                 | More than a dozen current listings, several offline and on-device. No advantage found.                                                                                                                                                   |
| 32, 33, 38                 | Espresso log, kitchen closing checklist, recipe costing | Not researched. Five food-trade tools were started in three days; another would deepen the cluster Apple's 4.3 looks for.                                                                                                                |
| 34                         | Home improvement cost tracker                           | Ten or more listings, one free and offline. No advantage found.                                                                                                                                                                          |
| 36                         | Aquarium livestock inventory                            | Belongs inside ReefJournal.                                                                                                                                                                                                              |
| 39                         | Care appointment notebook                               | Health-adjacent; outside what this task may build.                                                                                                                                                                                       |
