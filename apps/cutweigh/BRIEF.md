# Cutweigh brief

Queue rank 54 (Q26-A14, "Meat cutting yield calculator"). Written 2026-12-24 by the launch-factory run of 22:30. **Demand not validated.** "Cutweigh" is a working name and is not cleared: one web search on 2026-12-24 found no product of that name; our own Mac app is called CutFast, which is close.

## User and job

- **User:** an independent butcher, a farm-shop meat counter or a small meat processor who buys primals, sides or whole carcasses and prices the cuts by hand.
- **Job:** run a cutting test. Weigh what came in and note what it cost, break it down, weigh every cut, the trim, the bones and the waste, and learn three things: how much of the weight can be sold, what each kilogram of saleable meat really cost, and which shelf prices lose money.
- **Search phrase (one, hypothesis):** `meat cutting yield calculator`. Search volume: unknown.
- **Where it is used:** at the block, hands wet or gloved, often in a cold room with no signal. One hand, big targets, no account.

## Competitors (pages read 2026-12-24 through web search; none installed or run)

| Product                                                    | Link                                                                             | What it does                                                                                                                                                       | Why it is comparable                                                                                                                               | Price                               |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Livestock Carcass Calculator (Washington State University) | https://apps.apple.com/us/app/id1022439322                                       | Yield grade, dressing percentage and estimated cutability of beef, pork and lamb carcasses. Too few ratings to show an average. Version and last update: not read. | The only phone app the searches found for carcass yield. It grades a carcass; it does not record the cuts a butcher actually weighed or cost them. | Free                                |
| Butcher yield calculator (RaftLabs)                        | https://www.raftlabs.com/tools/butcher-yield-calculator                          | Web page: hanging weight in, the user's own cut rows with a share and a price per pound, value per cut out.                                                        | Same sum, on a web page. Nothing is saved, and it needs a connection.                                                                              | Free                                |
| Butcher Shop Yield and Cut Cost (Taskade kit)              | https://www.taskade.com/app/butcher-shop-yield-and-cut-cost-hlejj25ij7w68bnq     | A kit inside a workspace product: logs a cutting test, compares yield with a target, cost per pound after fat, bone and shrink.                                    | Closest in purpose. Needs a Taskade account and a connection.                                                                                      | Free to start; plan prices not read |
| Butcher yield calculator (Calculator Academy)              | https://calculator.academy/butcher-yield-calculator/                             | One formula on a web page.                                                                                                                                         | The quick free alternative.                                                                                                                        | Free, with ads (not verified)       |
| Paper yield-test form or a spreadsheet                     | https://opentextbc.ca/basickitchenandfoodservicemanagement/chapter/yield-testing | The textbook method, by hand.                                                                                                                                      | The strongest alternative: every trained butcher or chef knows it.                                                                                 | Free                                |

Two searches for a phone app that runs a cutting test ("yield test" / "cutting test" app; butcher "cut sheet" yield app) returned no App Store or Google Play listing besides the university grading app. That is two searches, not proof that none exists.

## Recurring complaint

**Unknown.** No rival has enough reviews to group. The hypothesis, taken from how the paper method works: the sums are done after the cutting, away from the block, so a weight that was missed or misread is only found when the sheet does not add up, and the test is rarely repeated when a supplier or a price changes.

## Our measurable advantage (hypothesis, not tested against anything)

1. **The ticket balances while you cut.** After every weight the app shows what is still on the block, in grams. A tub that was not weighed is still in that figure at the end. A misread weight only changes the remainder; it is found when the rest is put on the scale and compared.
2. **Real cost per cut, two ways.** Spread the cost by weight (after crediting trim and bones at their value) or by sales value, and see for each cut the break-even price and the margin at the shelf price.
3. **Reuse a test.** Price a new delivery of the same item from a saved test: new weight and cost in, expected kilograms and break-even price per cut out.
4. **Works in the cold room.** No account, no connection, saved on the phone, a sheet as text and a CSV out.

Targets to measure on a phone (none measured yet): a ten-line test entered in under two minutes; first weight entered within 20 seconds of a cold start; no sum differs from a hand calculation.

## Standalone or suite

Standalone. Closest siblings: Hatchpar (prep quantities for a food truck), Shelfdue (date checks in a grocery shop), ColdHold (temperature log), Pricerung (not a meat tool). None weighs a breakdown or costs cuts, and none is used by a butcher at the block. It is, however, **one more food-trade tool** in a week that already produced several; before it is submitted it must be looked at beside them (Apple guideline 4.3).

## Scope of 1.0

- Tests: item, supplier, date, weight in, cost (total or per unit), lines of three kinds (cut, by-product, waste) with weight and shelf price.
- Live balance, yield, loss, cost per saleable unit, break-even and margin per cut, price for a target margin.
- Kilograms or pounds; any currency symbol; no tax handling and no legal or food-safety claims.
- Reuse a test for a new delivery. Compare tests of the same item.
- Text sheet to share, CSV export, backup and restore.
- Local return nudges, review request, anonymous usage statistics as in every Foundry app. Free, no purchases.
- Not in 1.0: scale connection, barcode labels, photos, species yield tables (we never suggest a yield; every number is the user's own weight).

## Stop condition

Stop and park if, on a phone, entering a ten-line test takes longer than the paper form, or if butchers who try it (five asked) do not repeat a test within 30 days. Neither has been tested.
