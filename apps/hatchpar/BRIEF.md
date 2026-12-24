# Hatchpar: experiment brief

2026-12-24, launch-factory. **Demand not validated.** Queue entry Q26-A04, rank 17 (Food truck prep list).

**User and job.** The owner of a food truck or market stall, the evening before or the morning of a service. They need to know how much of each item to make for tomorrow's crowd, given what is left.

**Primary search phrase (hypothesis, US English).** "food truck prep list". Supporting: offline, no account. Search volume: unknown.

**Competitors** (listings read 2026-12-24; none was installed, so features are what each listing states)

| App | Price, ratings, updated | On this job |
|---|---|---|
| [Truckinvy](https://apps.apple.com/us/app/id6760367396) | Free download, 3.0 from 1, 2026-09-25 | Closest. Prep estimates from event attendance, inventory, recipes, team workspaces. Sell-outs and offline use not mentioned |
| [PrepFlow: Kitchen Prep & Print](https://apps.apple.com/us/app/prep-flow/id6777852876) | Free download, none, 2026-08-24 | Counts against fixed pars, waste log, label printing. No forecast from customers mentioned |
| [42 each](https://apps.apple.com/us/app/42-each/id567920014) | Free download, 5.0 from 1, 2018-06-27 | Suggests pars from past usage. Not updated since 2018 |
| [Chef Tools](https://apps.apple.com/us/app/chef-tools/id6774072226) | Free download, none, 2026-12-03 | Prep checklist typed by hand, no quantities worked out |
| [Foodtruck Pro](https://play.google.com/store/apps/details?id=com.foodtruckpro.app) (Android) | Free with a paid tier, under 10 installs shown, 2026-12-18 | Offline sales, stock and event profit. No prep quantities mentioned |

The strongest free alternative is a spreadsheet or a sheet of paper on the fridge.

**Recurring complaint.** Unknown. These apps have almost no reviews, so no complaint is claimed.

**Advantage to test.** Suggesting pars from past usage has a built-in fault: on a day an item ran out, usage is lower than demand, so the next list is short again. Hatchpar asks when it ran out and estimates what the rest of the service would have taken. None of the listings above mentions this. In the test suite, an item guessed at half its real demand reaches the right amount after one sell-out. That is arithmetic under an even flow of customers, not a field result.

**Overlap check.** ColdHold records timed temperatures; Pricerung compares supplier prices. Neither plans quantities. No app or prototype in this repo does. The queue lists ColdHold as a comparison because both are for kitchens; the job, the screens and the return reason differ.

**Skipped entries.** Ranks 13 to 16, 18 and 19 already have a project. Rank 9 (bakery planner) is already offered by BakeSlot.

**Activation event.** A day closed with its results.

**Cheapest falsification test.** Give five truck owners last month's notes for three services. Compare the list they would have written with Hatchpar's, against what was really left or ran out.

**Stop condition.** Park it if fewer than three of five close two days in a row, or if its lists are not closer than their own.

**Business model.** Free, no billing code.
