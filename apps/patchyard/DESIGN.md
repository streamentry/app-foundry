# Patchyard: product-specific design brief

2026-12-24, launch-factory draft, written before the UI. Every statement about users is an assumption until five quilters are observed. The name is a working name, not cleared.

**Audience / accessibility needs:** Home quilters planning a pieced quilt from one repeated block. The phone lies on the cutting table, read from arm's length, with a rotary cutter in the other hand. That means large figures, one big button for the frequent step, 48pt targets, text scaling, and fabrics told apart by letter and name as well as color.

**One job the first screen must accomplish:** Get from "what size quilt" to a cutting list. The plans list is the way back to a list that is half cut.

**Current alternative, point of improvement:** Paper and one calculator per sub-step. See `BRIEF.md`. No competitor was installed and no competitor screenshots were taken, so every comparison is a hypothesis.

**Design thesis:** _The list is laid on the cutting mat._ The quilt is drawn on a ruled mat, and every cutting instruction is drawn as the strip it describes: a bar as wide as the usable fabric, with the sub-cuts marked to scale and the leftover end shown as empty. A quilter checks the drawing against the cloth instead of rereading a sentence.

**Enduring principles:** one unit system per plan; the instruction looks like the cloth; never hide the real finished size. Colors, type and the shape of buttons may change with the platforms.

**Hierarchy / primary flow:**

1. Plans: four blocks of the quilt lead each row, enough to see the pattern they make, then name, finished size and how much is cut.
2. Plan: the mat with the quilt; blocks and finished size; what to buy per fabric; then one section per fabric with its strips. A bar fixed at the bottom always holds **the next cut** and one button, "Cut". Tapping it ticks that line and moves on.
3. Editor: the drawing stays at the top while size, block, fabrics and edges are changed with chips and steppers. The block is edited by tapping its own cells.
4. Settings.

**Signature interaction:** the next-cut bar. The usual list makes people find their place again after every strip. Here the place is kept, and one thumb is enough.

**Large quilts:** when a quilt has too many small blocks to draw quickly, the mat shows its top left corner, true to scale, and says so. It is never replaced by a simplified pattern.

**Unconventional choice:** no "Calculate" button. The result is always current, and when a block does not split evenly the editor says so and offers the nearest block sizes that do, instead of printing sixteenths nobody can cut.

**Typography:** SF Rounded (iOS) and Roboto Medium (Android) for figures and titles; system sans for the rest. No font files. Scale: 34 screen title, 28 key figure, 20 cut size, 17 body, 14 caption. Figures are tabular. Text grows to at least twice its size; from 1.5x, rows stack.

**Palettes:** `src/ui/palette.ts`. Chalk-blue ground with indigo ink; the mat is a deep green panel in both themes; magenta, the color of a fabric marker, is only for the next cut and the main action; green with a check is only for "cut". `tests/palette.test.mjs` holds text pairs to 4.5:1 in both themes.

**Shape / density:** soft 16pt panels, fabric swatches with a pinked (zigzag) lower edge, no outlines around cards. Loose spacing between fabrics, tight within one.

**Icons and controls:** `@foundry/icons`, medium weight. Settings, edit, share and delete are icon-only with spoken labels. Domain marks: `ruler` for sizes, `cart` for buying, `puzzle` for the block. Visual anchor above the fold: the quilt drawing on the plans list, the plan and the editor.

**Art direction:** original vector icon: a four-triangle pinwheel on the green mat with one magenta stitch line. The splash uses the same mark on the ground color. No photographs, no generated art, no traced patterns. The starting blocks are traditional geometric constructions under generic names.

**Motion:** system transitions only, and nothing moves by itself, so reduced motion needs no alternative.

**States:** no plans; a block that does not split; a size that needs too many blocks; everything cut; a plan that cannot be read (kept and counted); plans or settings that cannot be read from storage (nothing is written over them, retry offered); a plan deleted while its editor was open (save as new, or discard); 500 plans, the most the app and a backup hold; a refused save (said, and the screen keeps what is saved); a rejected backup (nothing changes); unsaved edits (asked before leaving).

**Editing after cutting:** a tick belongs to the exact line it was made on, and to that fabric: the letter of a removed fabric is not used again in the plan. Saving an edit keeps ticks made while the editor was open. If an edit changes the size or count of a line, that line loses its tick and the app says how many did, because the cloth no longer matches.

## Return nudges

Off until the quilter accepts an offer shown on a plan after the first cut is ticked. Permission is asked only then. Local notifications only.

**Voice:** a friend at the next table: dry, exact, unhurried. Always names the real plan and a real number from it. Do: state the fact and stop. Do not: exclamation marks, guilt, "we miss you", emoji, streaks, deadlines the quilter did not set.

- **Next cut** (`cut`): a plan with some lines ticked and some not. "Next up on Porch quilt: 4 strips of Indigo, 2 1/2 in wide. One album side, maybe less."
- **Shop list** (`shop`): a saved plan with nothing cut yet. It waits for a Saturday and carries the exact amount to buy, so the notification is useful in the shop even if it is never tapped. That is the unusual one. "Porch quilt needs 2 yd of Indigo. Now it is written down where you will see it."

**Rules** (`src/core/nudges.ts`): on days 3, 8 and 17 after the last visit, so the gaps are 3, 5 and 9 days, each at the first reminder hour after that many full days; shop reminders move on to the next Saturday, and the one after keeps at least three days' distance; one part-cut quilt may be named each time, with another line, and with several quilts they take turns; the hour is the one chosen in Settings, or else the hour the app is usually opened (at least three days of openings, two of them within an hour of each other, from the last 14 days of use), or else 10:00; at most three pending; at most one a day; 8:00 to 20:00 only; after three ignored in a row, a single one after seven days; nothing later than 21 days after the last visit. Every visit and every change cancels what is pending and plans again from the saved plans, so a finished or deleted plan is never mentioned. Eight lines for each kind, never the same line twice in a row. Copy is an agent draft: **human review pending**.

## Differences from the closest Foundry apps

Compared from code and design files on this branch, not from side-by-side captures.

| Dimension              | Pricerung                      | ColdHold                    | Patchyard                                                      |
| ---------------------- | ------------------------------ | --------------------------- | -------------------------------------------------------------- |
| Information hierarchy  | cheapest supplier first        | units that are due first    | the drawing first, then what to buy, then what to cut          |
| Screen composition     | ladder on one rail             | board of status cards       | ruled mat panel, strips drawn to scale, fixed next-cut bar     |
| Shape and density      | square labels, 2pt black edges | dense operational cards     | soft panels without outlines, pinked swatches                  |
| Imagery                | carton-label figures           | thermometer scale           | the user's own quilt, drawn from the plan                      |
| Motion and interaction | type a pack, compare           | keypad and required actions | tap the cells of a block; one button walks through the cutting |

Skeinlot (yarn stash) is the closest by audience. It is not on this branch, so it was compared by its description in `BRIEF.md` only.

**Platform differences:** native stack with the system back gesture; system switch, alert, share sheet and file picker; SF Symbols and Material Symbols. The pickers for a cell and a fabric open in place under the thing they change, so no sheet covers the drawing.

**Localization:** English only in 1.0, as in Pricerung. Layout uses start and end instead of left and right; the quilt and strip drawings keep one direction. RTL has not been seen running.

**Usability targets (not measured):** a throw quilt of two-fabric triangle blocks planned in under 60 seconds and at most 12 touches after the first launch; 5 of 5 quilters name the next cut correctly after a break.

**Anti-patterns:** (1) No mixed units, and no converted inch constants in a metric plan. (2) No sizes finer than a ruler shows. (3) No form of twenty number fields; no pattern-library look copied from quilting software.

**Usage statistics and privacy:** `<TelemetryProvider>` wraps the root in `app/_layout.tsx`; the "Share anonymous usage statistics" switch is in Settings under "Your data", on by default. One coarse event, `feature_used`, with `plan_saved` or `list_shared`. Never names, sizes or fabrics. Privacy text follows `docs/TELEMETRY.md`.

**Design-review evidence:** none. No screen has been seen running; see `QA.md`.

## Performance budgets

The phone is picked up between cuts, so opening to the next cut must feel immediate. Devices (assumed): iPhone SE (3rd gen) and Pixel 6a. Dataset: 100 saved plans, the largest with 30 by 30 blocks. Flow: open, open a plan, tick three lines, change the block size.

```json
{
  "ios": {
    "coldStartP90Ms": 1400,
    "feedbackP95Ms": 80,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 220,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2000,
    "feedbackP95Ms": 120,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 260,
    "downloadMiB": 45
  }
}
```
