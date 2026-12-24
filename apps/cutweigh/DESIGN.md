# Cutweigh design brief

2026-12-24. Written before the screens. No screen has been seen on a simulator or a device, and no butcher has been
asked, so every choice below is an assumption.

## Audience and needs

One person at a cutting block: an independent butcher, a farm-shop counter, a small processor. One hand holds the
piece, the other is wet or in a glove. The room is cold, bright and has no signal. They read a scale all day, know
their cuts by their own names and price them by hand. Many never open a spreadsheet. Needs: large figures, targets
that forgive a wet thumb, as little typing as possible, and no status that depends on seeing a color.

## Job and success

"What did this piece really cost me, and which price loses money?" Success: a ten-line test is entered in under two
minutes, the first weight within 20 seconds of a cold start, and a tub that was not weighed is still in the balance before the knife is put away. A misread weight only changes the remainder: it shows when the rest is weighed and does not match. None of this has been measured.

## Thesis: the ticket must balance

A test is one scale ticket that fills from top to bottom. Its last line is always the weight still on the block, and it
counts down to zero as cuts are weighed. The ticket never hides an error: more weighed out than came in is written down
as such, and what is missing at the end is written down as loss.

**Signature visual: the block bar.** One bar, the full width of the screen, edge to edge. It stands for the weight that
came in. Every weighed line fills its share: cuts are solid, by-products are upright stripes, waste is lying lines. The
rest is an empty outline, which is what is still on the block. When more is weighed than came in, the bar shrinks to
make room, a post marks where the incoming weight ends, and the part beyond it is a row of blocks. Shape says
everything; color only repeats it.

**The unconventional choice.** The app works on what is _left_, not on what has been entered. The largest figure while
weighing is not a total but the weight the scale should still find on the block.

## Information architecture

There are no tabs. One test is a short run of pages, and the block bar stays in the same place under the title on each
of them, so that it is always the same piece of meat.

- **Book** (front page). The open ticket first, with its bar and a Weigh button. Below, one line for each item: name,
  newest yield, small trend.
- **Ticket.** The bar, the lines as on a printed ticket, the balance as the last line, Close.
- **Weigh.** The bar and what is left, names to tap, the number pad.
- **Costs.** By weight or by value; for each cut its price, break-even and margin; the target margin.
- **Price.** The number pad again, for one shelf price after the other.
- **Reuse.** New weight and cost in, expected weights and break-even prices out.
- **Item.** All tests of one item: yield bars over time, suppliers, best and worst. Yield is the weight of the cuts over the weight in; cuts and by-products together stand beside it on the ticket. A price never moves a yield.
- **Start** (name, weight in, cost, supplier, date) and **Settings**.

## Primary interaction

Weigh. Tap a name, type the weight, tap **Next**. The pad stays up, the line drops into the bar, the balance falls, and
the next name is one tap away. When nothing is left, Close appears here too. Names are chips: first the ones this item had last time and is still missing, then the
user's other names, then a short general list (Loin, Shoulder, Trim, Bone, Fat). There are no yield tables and no
suggested yields; every number is the user's own weight. The line weighed last on this visit can be taken back beside the balance; older ones are deleted from their own page, after a question. The first figure typed replaces an old weight, and a clear key empties the entry. A new name can be cancelled, and the weight typed so far is still there.

## Composition

Two materials. Above lies the **paper**: the ticket, without cards, boxes or shadows; its parts are divided by white
space and single rules. Below stands the **counter**: a dark slab across the foot of the screen, from edge to edge,
where everything is that a thumb presses. On Weigh and Price the counter holds the pad and takes the lower half. On
other pages it holds at most two actions and one of them is the main one. A ticket line runs from the name along a
dotted leader to the figure, as on a price board. In landscape the counter stands at the end side,
scrolls if it has to, and its keys are 48 pt.

## Typography

Figures and names are in a slab serif, the lettering of price boards: Rockwell Bold on iOS, which comes with the system
and whose ten figures have the same width (measured on the macOS copy of the font: 0.63 em, the 7 within 0.001 em). Android has no slab
serif, so it uses the system sans in bold with tabular figures. Sentences and small print are in the system text face.
No font file is shipped. Sizes: 48 weight on the pad, 40 balance, 28 page title, 21 names and figures on a line, 16
text, 14 small print. Text follows the system size. Lines stack above 1.35 times. Where the screen is under 680 pt high or text is that large, Weigh shrinks the bar and the balance; the counter scrolls if even that is not enough, so no key is out of reach. The two readouts stop growing at 1.4
times and shrink to fit one line, because they are already the largest thing on the page; pad keys stop at 1.6 times.

## Color (semantic, light and dark)

| Token     | Light   | Dark    | Use                                                         |
| --------- | ------- | ------- | ----------------------------------------------------------- |
| paper     | #F3E9D8 | #1D2427 | Ground: butcher paper by day, slate board by night          |
| sheet     | #FBF6EA | #2A3438 | Field to write in, pressed line                             |
| ink       | #241C15 | #F3F1E9 | Text, outline of the bar                                    |
| soft      | #665746 | #B4BDBC | Small print, leaders, symbols that label                    |
| rule      | #CDBB9C | #4A5659 | Rules                                                       |
| oxblood   | #8A1C22 | #F0968C | The main action, and a price under break-even. Nothing else |
| onox      | #FFF8EC | #2C0A0A | Text on oxblood                                             |
| counter   | #2C2A27 | #101517 | The slab at the foot                                        |
| key       | #45423D | #2F3A3F | Keys and second actions on the counter                      |
| chalk     | #F6F0E4 | #F3F1E9 | Text on the counter and on keys                             |
| haze      | #CBC2B4 | #AEB8B8 | Small print on the counter                                  |
| cut       | #3A2C22 | #E9E5D8 | Solid part of the bar                                       |
| byproduct | #8B6426 | #D9B168 | Upright stripes                                             |
| waste     | #6F6A63 | #98A3A4 | Lying lines                                                 |

The dark theme is a chalked slate board, not an inversion: the ground is a cold blue-grey, cuts are chalk, and the
counter is darker than the board. `tests/look.test.mjs` holds text to 4.5:1 and shapes to 3:1 in both themes and
compares this table with the code. More weighed than came in is a fault of the scale or the thumb, not a price, so it
is said in ink with a triangle and words, not in oxblood.

## Shape and density

The main action looks like an enamel shop sign: oxblood with a light rim, because oxblood alone is too close to the dark
counter.

Square. Keys and buttons have 3 pt corners, like a cleaver's heel; nothing is a pill and nothing is round. Keys and name
chips are 56 pt or taller, other targets 48 pt. Ticket lines are 52 pt. Keys are 6 pt apart, so that a wet thumb
between two keys lands on one of them.

## Icons and imagery

`@foundry/icons`, regular weight, outline. A cut is a pair of scissors, a by-product two turning arrows, waste a circle
with a bar, always with the word. App icon, drawn by `scripts/draw-art.mjs`: a cleaver whose blade is the block bar,
three quarters filled. No photographs, no meat, no animals. An empty state shows an empty bar.

## Motion and feel

Pages move as the platform does it. A new part of the bar grows into place in 180 ms; with reduced motion it is simply
there. One success haptic when a line or a test is saved, none on errors, a light tick on pad keys.

## Important states

Empty book; open ticket with nothing weighed; weight left; balance at zero; more out than in; closed with loss; closed with too much out (left out of best, worst, trend and suppliers, and marked); a cut without a price; all prices zero; by-products worth more than the cost; no cut at all; a price under break-even (by weight only: by value all parts share one margin); two currencies for one item (cost is not compared); only one test of an item; a test that cannot be
reused; one saved test that cannot be read (it is kept, counted and can be sent out); storage that does not open; data
from a newer version; a full phone; a refused restore; nudges blocked by the phone.

## Platform differences

iOS: native stack with swipe back, SF Symbols, Rockwell, system alerts. Android: system back, Material Symbols, bold
Roboto, edge to edge. The date has day steps and a Today button, because a test is almost always from today or yesterday, and the phone's own calendar for a day further back. Backup files open through each system's own picker.

## Large text, screen readers, right to left

Lines stack instead of clipping. The pad has one label per key; the readout speaks the unit ("two point three
kilograms"). The bar is one element: "24.6 kilograms in. Cuts 14.2, by-products 4.1, waste 0.6, still on the block 5.7
kilograms." Layout uses start and end; the bar fills from the reading edge; the number pad keeps its order in every
language, as phones do.

## Voice

The one at the next block: thirty years in, says it once, over the shoulder, without looking up. Dry. Names the piece
and the figure. Do: "4.2 kg of forequarter is still on the ticket. Did it walk?" Do not: praise, scold, hurry, use
exclamation marks or emoji, joke about animals, give advice about food safety, tax or law, or say what a yield should
be.

### Return nudges

Local notifications, one waiting at most. Asked for only after the first closed test, on its ticket. Three kinds, each
with a switch, and one time of day:

- **Open ticket**: a test left open for a day or more with weight still on the block. "The ticket does not balance yet.
  Forequarter: 4.2 kg still on the block."
- **Numbers gone stale**: the newest test of an item is older than the number of weeks set. "Same price, older beef.
  Lamb shoulder was last tested 9 weeks ago."
- **Under break-even**: in the newest test of an item a cut sells for less than it costs by weight. With By value chosen there is none. "Shin is selling under its
  own cost. 9.50 on the board, 10.42 on the ticket."

What makes them more than reminders: each is a sum from the user's own book that does not come out. Rules: 08:00 to
21:00, at most one a day and three days apart, not within a day of the last visit, a fortnight apart after two that were
ignored, silence after four weeks without a visit, the same subject at most once in 30 days, no line twice in a row. A
waiting nudge is replaced or cancelled after every change. Six or more lines per kind in `src/domain/nudgeLines.ts`.
Item names and prices can show on the lock screen; Settings says so.

## Review request

After three closed tests on three different days, on the Book when the user is idle, at most once per version and per
120 days, through `@foundry/review-request`. Opening and closing the same test again does not count twice.

## Performance budgets (none measured)

Cold launch to a usable Book under 1.8 s on the slowest supported phone with 500 tests of ten lines. Key press to digit
on screen under 50 ms. Next to saved and redrawn under 120 ms. Scrolling 500 items without a dropped frame at 60 Hz in
95% of frames. Peak memory under 200 MB. Download under 35 MB.

## Anti-patterns

A form with "Quantity" and "Unit price" as the first thing seen. Cards in a grid. A pie chart. A dashboard of totals.
Red for everything. Cartoon animals, meat photographs, a cow with dotted lines. Suggested yields. A sum that quietly
leaves something out.

## How it differs from its siblings

From the briefs and code of the other apps; nobody has compared running builds.

| Dimension     | Cutweigh                                          | Furrowlot                              | Hatchpar                  | Skeinlot                        | Shelfdue, Crateback, Pricerung                       |
| ------------- | ------------------------------------------------- | -------------------------------------- | ------------------------- | ------------------------------- | ---------------------------------------------------- |
| Hierarchy     | What is left of one piece, then its cost          | The day's total, then lots and beds    | How many are left to make | A sentence that says yes or no  | Jobs of the day; balance per customer; cheapest rung |
| Composition   | Paper above, dark counter below, bar edge to edge | Tab bar, ruled ledger sheets           | Two-column board of tiles | Full-width bands, masthead tabs | Shelf labels; perforated stubs; ranked rows          |
| Typography    | Slab serif for names and figures                  | Fixed-width figures, book serif titles | Futura                    | Book serif with italics         | Condensed heavy; system heavy; condensed Avenir      |
| Shape/density | Square 3 pt slabs, dotted leaders, no boxes       | 6 pt sheets, dense lists               | 16 pt soft cards, pills   | No corners, round skeins        | 10 pt labels; stubs; 2 pt black edges                |
| Imagery       | One bar in solid, stripes and lines               | Bed strips, crate tags                 | Pans filling up           | Skeins in their shade           | Round sticker; stacks of bars; ladder                |
| Interaction   | Name chip, pad, Next, balance counts down         | Pad for a crate that adds up           | Tick, step, count         | Touch the skeins                | Date keypad; tap to add one; type a pack size        |

Closest: Furrowlot also has its own number pad and also weighs. There a reading adds to a harvest total under a tab bar;
here it is taken off one piece. Whether that is enough to tell them apart can only be judged on running builds.
