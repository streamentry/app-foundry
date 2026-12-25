# Boltrun: product brief

Queue entry: rank 150, Q26-A41, "Upholstery fabric calculator". Written 2026-12-25 before any code.
Status: **demand not validated**. Built by the scheduled launch-factory task; no field test was done first.
"Boltrun" is a working name. It is not cleared: no trademark search was made.

## User and job

- **User:** one-person and small upholstery workshops, and serious hobby re-upholsterers, quoting a job before the
  customer buys the fabric.
- **Job:** turn a list of cut pieces into the yardage to order, with the pattern repeat, the direction and the roll
  width taken into account, and show the cutting layout on the roll, so that the number can be trusted and then
  followed at the cutting table.
- **Today's workaround:** a printed yardage chart, a sketch on squared paper, or experience plus a spare yard.
- **Search phrase (hypothesis, en-US):** `upholstery fabric calculator`. Search volume: unknown.

## Rivals read on 2026-12-25

Found by web search. Listings only; none was installed or run, so every comparison is a hypothesis. A price, version
or rating that is not in the table is unknown to us.

| Product                                  | Link                                                                                         | What the listing says                                                                                                         | Price            |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Upholstery Job Tracker (iOS)             | https://apps.apple.com/us/app/upholstery-job-tracker/id6794619219                            | Rounds each cut length up to the vertical repeat and adds them. No layout; it says layout judgment stays with the upholsterer | unknown          |
| Fabric Calculator: Cut Planner (Android) | https://play.google.com/store/apps/details?id=com.syanac.selvage                             | Rectangular panels on a roll width, straight repeats, remnants                                                                | unknown          |
| Fabric Calculator, Patch Media (Android) | https://play.google.com/store/apps/details?id=com.patchmedia.fabriccalculator                | General: repeat, seam allowance, nap, simple cutting rows                                                                     | unknown          |
| Fabric Calc (iOS)                        | https://apps.apple.com/app/id351992303                                                       | Width conversion and price, no repeat                                                                                         | $9.99            |
| StitchDesk (web)                         | https://www.gappsy.com/tools/stitchdesk/                                                     | Workshop software; pattern matching is part of the Pro plan                                                                   | from $29 a month |
| Free web charts and calculators          | https://www.fabricyardagecalculator.com/upholstery , https://www.bettertex.com/yardage-chart | Typical yardage per type of furniture                                                                                         | free             |

**Recurring complaint:** unknown. No reviews were found. Top-grossing rank: unknown.

## Our advantage (a hypothesis, not tested)

On a phone, offline and free, the app draws the actual layout on the roll and compares "up the roll" with
"railroaded" for the same job, with a motif centred on chosen pieces, half-drop repeats, one-way nap, and welt or bias
strips. These are the cases that the generic calculators leave to mental arithmetic, going by their listings.

Measurable targets:

1. A 12-piece armchair entered and a yardage shown in under 2 minutes. Not measured.
2. The total is never below a lower bound worked out independently, every piece lies inside the roll, none overlap, and
   every repeat rule holds. Held by property tests (`tests/layout.test.mjs`).

Where we are weaker: rectangles only (no curved or nested shapes), no pattern carried on across a seam or from back to
seat (which a patterned sofa of several panels needs), a heuristic and not the shortest possible layout, no
customers, invoices or photos, no sync, English only, and rivals are on the market while Boltrun is not.

## Difference from the rivals and the siblings

Four of the six dimensions of `DESIGN.md` at the repository root have to differ. Judged from code, briefs and listings;
nobody has compared running builds. The look of the rivals is unknown beyond their listings.

| Dimension              | Boltrun                                                        | Skeinlot                           | Crateback                         | Rivals, from their listings                    |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------- | --------------------------------- | ---------------------------------------------- |
| Information hierarchy  | One length to order, then the drawing that explains it         | A sentence that names a dye lot    | Who has held crates longest       | A form, then a total                           |
| Screen composition     | A drawn roll between two tape edges, a worksheet beside it     | Full-width printed bands, masthead | Perforated stubs, two-column slip | Unknown beyond "calculator" and "cutting rows" |
| Typography             | Geometric tape numerals with stacked fractions                 | Book serif with italics            | Heavy system figures, caps heads  | Unknown                                        |
| Shape and density      | Square cloth pieces, hairline chalk, dense                     | Fully round skeins, airy           | Square stubs, dense               | Unknown                                        |
| Imagery                | Pieces to scale with chalk marks, repeat lines and motif rings | Skeins in their own shade          | Stacks of bars                    | Unknown                                        |
| Motion and interaction | Pan and pinch a roll, touch a piece to ask why it lies there   | Touch skeins to pick an amount     | Tap to count at a door            | Unknown; none describes a zoomable roll        |

## Sibling overlap

- `apps/ideas/woodworking-cutlist` is a form over the shared prototype engine: board length, cut length, number of
  cuts. It shares the idea of cutting pieces from stock, and no code. It has no layout. A board has no repeat grid, no
  print direction, no choice of running the job sideways, and no welt cut from what is left; those are what Boltrun is
  about. If the cut list is ever built out, it could borrow the packing idea, not the rules.
- `apps/ideas/fabric-stash` keeps a stock of fabric. `apps/ideas/sewing-measurements` keeps body measurements.
  `apps/skeinlot` keeps yarn by dye lot. `apps/patchyard` does not exist on this branch. None works out a layout.

The closest rival by its listing is Fabric Calculator: Cut Planner, which already lays rectangles on a roll with straight
repeats. What Boltrun adds to that is half drop, centered motifs, welt and the comparison of both runs. That this is
worth switching for is not shown.

**Decision:** standalone. Separate user (a trade), separate job, and no app here that could host it. Review the decision
after the first field look.

## Ranks passed over on the way to 150

- 125 climbing route log: crowded on prior knowledge (Kaya, TheCrag, Vertical-Life). Not searched.
- 126 tile layout: searched. TilePro, Flooring, TileWright, TileCalc and TilePlan already centre layouts and show edge
  cuts.
- 128 fence posts: searched. Fence Calculator Pro, Fence Calculator: Materials, Fence Genius and more.
- 131, 134, 136, 137, 144, 147: crowded on prior knowledge only. Not searched.
- 135: for children.
- 140 pipe cut list: searched. Pipefitter's Mate and PipeMetric Pro cover stock lengths and take-outs.
- 141 window survey: searched. Windowmaker Measure, MrWindow. Left for a later run, not ruled out.
- 142 heating oil log: not searched.
- 146 cabinet doors: searched. A Cabinet Doors Calculator app and free web calculators.
- 127, 129, 130, 132, 133, 138, 139, 143, 145, 148, 149: existing prototypes under `apps/ideas` ("Review project"), not
  new products.

## Baseline and stop condition

- **Task:** quote the fabric for a 12-piece armchair in a 27-inch repeat on a 54-inch roll.
- **Baseline:** unknown. No rival was run and no upholsterer was watched.
- **Stop:** if after a first field look upholsterers say they trust their yardage chart more than a drawn layout, or if
  the screens cannot make a layout readable on a small phone, park it.

## Not covered

Search volume, review mining, installed-rival comparison, user observation, willingness to pay. All unknown.
