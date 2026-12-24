# Shelfdue: experiment brief

2026-12-24, launch-factory. **Demand not validated.** Queue entry Q26-A07, rank 26 (Shelf expiry tracker). The name is a working name, not cleared: one web search on 2026-12-24 found no app called Shelfdue; no trademark or store search was done.

**User and job.** The owner or one member of staff of a small grocery, corner shop, deli or farm shop, walking the shelves before opening. They need to know which packs to mark down today and which to take off sale, and at the end of the month what out-of-date stock cost and which products they keep over-ordering.

**Primary search phrase (hypothesis, US English).** "shelf expiry tracker". Supporting: offline, no account. Search volume: unknown.

**Competitors** (store listings found by web search on 2026-12-24; none was installed, and prices, ratings and review counts were not read from the stores, so features are what each listing or the search summary of it states)

| App                                                                             | Source            | On this job                                                                                                                                                                      |
| ------------------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [BatchDue](https://apps.apple.com/pl/app/batchdue/id6774978600)                 | App Store listing | Closest. Product, batch number, quantity and expiry date, alerts at 7, 14 and 30 days, for small shops. Free tier limited to 5 active batches; CSV export and analytics are paid |
| [Date Check Pro 2](https://apps.apple.com/cg/app/date-check-pro-2/id1317947591) | App Store listing | Expiration management for food retailers by Upshop. Built for chains with store systems; not aimed at a single small shop                                                        |
| [ExpiryDay - Expiry Tracker](https://apps.apple.com/app/id6469934627)           | App Store listing | Free with in-app purchases. Lists expiring products per location for stores and warehouses. No markdown steps or loss totals mentioned                                           |
| [Expiry Date Manager](https://apps.apple.com/us/app/-/id6761185523)             | App Store listing | Scans a barcode and alerts before expiry. Written for household pantries and medicine cabinets                                                                                   |
| [Best Before - Food Tracker](https://apps.apple.com/us/app/id1530888228)        | App Store listing | Household food tracker. One review quoted in the search result says items without a barcode could not be added                                                                   |

The strongest free alternative is the one most small shops use: reading dates off the shelf on a walk, with a sticker gun, and nothing written down.

**Recurring complaint.** Unknown. Two things were seen once each and are not a pattern: a free tier capped at five batches (BatchDue's own listing) and an entry flow that needs a barcode (one Best Before review). No review sample was read.

**Advantage to test.** Three hypotheses, none measured against a rival:

1. _A date in four digits._ The date on the pack is typed as day and month on large keys; the year is worked out and the full date is read back with its weekday. Target: one batch of a known product logged in at most eight taps (product, four digits, count, save), under 10 seconds. Not timed with a user.
2. _The walk says what to do, not only what is near._ Each product has its own number of days for a first markdown; a final markdown falls in the last quarter of that; the day after the date the batch is listed to pull. Jobs are grouped by shelf section in walking order. The listings above describe alerts at fixed day counts.
3. _What dates cost, free._ Every pull and markdown is kept with its count, so a month shows units and shelf value written off and the products pulled from two or more batches. CSV and backup are free and unlimited.

**Where it is weaker today.** No barcode scanning, no shared use between two phones, no batch or lot numbers, no photos. Its notes are fewer than fixed 7, 14 and 30 day alerts: unanswered, they thin out after three mornings and stop. Dates are typed day and month first (or month and day); packs printed year first, or with a month and year only, have to be converted by the user. A pull closes the batch, so a few damaged units cannot be written off while the rest stay open. A shop that wants any of those is better served by BatchDue or a point-of-sale system.

**Not claimed.** Shelfdue is the shop's own notebook. It is not a food-safety, HACCP or stock-control system and does not decide whether food is safe to sell. It says so once, in Settings.

**Overlap check.** ColdHold logs fridge temperatures for kitchens; Hatchpar plans food-truck prep quantities; Pricerung compares supplier case prices; Furrowlot logs harvest weights. None holds dated batches or markdowns. This is the fifth food-trade tool in the portfolio, and the fourth started in three days: it has a different user (a retailer, not a kitchen or a grower), a different unit of work (a dated batch on a shelf) and a different return reason (the morning date check). Kitchen closing checklist (rank 33) and Recipe costing calculator (rank 38) are later entries that belong inside ColdHold and Pricerung, not in new apps. Food expiry for households (pantry trackers) is a different job and is not planned as a mode here.

**Skipped entries.** Ranks 24 and 25 already have a project under `apps/ideas/`.

**Activation event.** A batch closed: sold out or pulled.

**Cheapest falsification test.** Ask five shop owners to do their usual date walk for a week with a paper sheet (product, date, action taken), then a week with the app. Compare packs found past their date on the shelf, and whether the owner can name the three products they wrote off most.

**Stop condition.** Park it if fewer than three of five log batches on four days of the second week, or if none changes an order after seeing the month's losses.

**Business model.** Free, no billing code.
