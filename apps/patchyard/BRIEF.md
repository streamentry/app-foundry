# Patchyard brief

Working name, not cleared. Queue entry Q26-C04, rank 53, "Quilt block calculator". **Demand not validated**: built at the owner's request for the launch-factory task, without the pre-build field test.

## User and job

- **User:** a home quilter planning a pieced quilt from one repeated block, at the cutting table with a phone.
- **Job:** turn a finished quilt size into a block count and one cutting list per fabric, with the fabric to buy.
- **Current workaround:** paper and a free calculator per sub-step (one for block count, one per unit type, one for yardage), added up by hand.
- **Search phrase (en-US, hypothesis):** `quilt block calculator`. Search volume unknown.

## Competitors (listings read 2026-12-24; none installed)

| App                            | Link                                                   | Price                                              | Ratings      | Last update                    | Why comparable                                                                                                  |
| ------------------------------ | ------------------------------------------------------ | -------------------------------------------------- | ------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Quilt Geek Quilting Calculator | https://apps.apple.com/us/app/quilt-geek/id6499062474  | Free; Premium 7.99 USD a month or 49.99 USD a year | 4.7 from 145 | 2.1.2, 20 Oct (year not shown) | Closest: quilt size to block count, per-fabric cutting, metric. Block calculators and saving need Premium.      |
| QuiltingCalc                   | https://apps.apple.com/us/app/quiltingcalc/id390366459 | Free, contains advertising                         | 4.3 from 148 | 8.0.1, 2025-09-15              | Strongest free one. Separate calculators; no block count from a quilt size and no combined list in the listing. |
| QuiltSize                      | https://apps.apple.com/us/app/quiltsize/id1023134153   | 0.99 USD                                           | 1.0 from 3   | 2.5.2, 2024-09-08              | Block count and diagram only; cutting is a second paid app.                                                     |
| Quilt-a-lator                  | https://apps.apple.com/us/app/id6752760090             | 4.99 USD                                           | 5.0 from 1   | 1.0.1, 2025-11-30              | Unit cutting sizes, cut chart PDF, totals by fabric. Quilt size to block count not stated.                      |

Google Play search "quilt block calculator" on 2026-12-24 listed Quilting Calculators, Quilt Geek, Quilt Calc: Binding & Yardage, Quilt Blueprint and Quilt Math. Ratings and downloads were not shown; none was opened.

## Recurring complaint

Sample is small: 7 dated reviews across the four listings, 2017 to 2025. Not established.

- Scope stops early: QuiltSize "only tells you the quilt size" (2018-12-28).
- Cost appears after install: Quilt Geek review of 2025-09-19 on the trial and fee; QuiltSize review of 2017-11-11 on paid extras.
- Units mixed in one answer: QuiltingCalc review of 2017-11-12.

## Our measurable advantage (hypothesis, not tested against an installed rival)

1. **One pass, free:** quilt size, block and fabrics in; block grid, one cutting list per fabric (strips across the fabric width, then sub-cuts) and fabric to buy out. Target: a throw quilt of half-square-triangle blocks in two fabrics planned in under 60 seconds and at most 12 touches after the first launch. The rivals' touch counts are unknown.
2. **One unit system per plan:** inches with eighths, or centimetres. Never both in one answer.
3. **Plans are saved without payment or an account**, with backup, restore and a readable export.

Where we are weaker: no drawn quilt layout editor, no on-point setting, no paper-piecing, fewer unit types than Quilt Geek, no PDF in 1.0.

## Standalone or suite

Closest sibling: Skeinlot (yarn stash by dye lot, PR 191). Different craft, a calculation instead of an inventory, no shared return reason. Prototypes `apps/ideas/fabric-stash` and `apps/ideas/sewing-measurements` are record keepers, not cutting maths. Decision: standalone. Review date: 30 days after any release.

## Scope of 1.0

- Quilt target size or a block grid, finished block size, sashing and border widths, seam allowance (default 1/4 in or 0.75 cm), fabric width.
- Units per block: plain square, half-square triangle (two at a time), four-patch, nine-patch, flying geese (four at a time), rail fence. Each unit names its fabrics.
- Output: blocks across and down, real finished size against the target, pieces per fabric, strips and sub-cuts, fabric per fabric rounded up to a shop step (1/8 yd or 10 cm), binding and backing.
- Saved plans, "cut" ticks per line, text export, backup and restore.
- Local return nudges tied to real state (a plan with lines not ticked).

Out: accounts, payments, ads, medical, legal or tax content, user content shared with others, content for children.

## Stop condition

Park it if the cutting maths cannot be shown correct against published quilting formulas in tests, if a side-by-side with Quilt Geek and QuiltingCalc on a phone shows no saving in touches or time, or if it looks like Skeinlot with names hidden.
