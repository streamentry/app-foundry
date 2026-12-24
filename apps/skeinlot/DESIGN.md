# Skeinlot design brief

2026-12-24. Written before the screens. Nobody has seen a screen yet, on a device or anywhere else, so every
choice below is an assumption.

## Audience and needs

A knitter or crocheter with 20 to 300 yarns, sitting on the floor with an open bin, or standing in a shop with
one hand on a shelf of merino. They know yarn by its label and its colour, and they think in skeins. Many are
older than the average app user and many wear reading glasses. Needs: large print, no typing where a tap will
do, nothing that depends on telling two colours apart, and an answer that can be read aloud in one breath.

## Job and success

"Can I make this from what I have, in one dye lot?" Success: the answer is on the project page as a sentence that
names the lot, and is at most three touches away from the project list. If the answer is no, the sentence says
how many skeins to buy and of which lot.

## Thesis: the ball band

A skein of yarn wears a paper band with everything worth knowing printed on it: the maker's name in a bookish
face, the colour, the lot, the length. Skeinlot prints its answers on such bands. A band runs off both edges of
the screen, as if it went round the back, with a double rule at the top and one at the bottom. Between the rules
lies the yarn itself, drawn skein by skein.

**Signature visual: the skein strip.** Every lot is drawn as a row of skeins in the yarn's own shade, one shape per
skein, and a part skein is drawn that much shorter. Skeins that are spoken for have a running stitch sewn under
them; free skeins have none. The stitch is exact to a tenth of a skein. It is a shape, not a colour, and the
numbers always stand beside it.

**The unconventional choice.** An amount is not typed. It is picked by touching the skeins: touch the fourth and
four are chosen, then fine steps of a half and a tenth. People count skeins by pointing at them.

## Information architecture

One front page with three words printed across its top like a masthead: **Shelf**, **Projects**, **To buy**. They
are the switch; there is no tab bar. Everything else is a page pushed on top.

- **Shelf.** Yarns sorted by name; a row of places filters them, a search field opens from
  the symbol. Each band: name, colour, up to three lots as strips, and how much is free as the large number.
- **Yarn.** The free amount, then one band per lot with its label, its strip and which project holds what.
- **Projects.** Name, what it needs, and the lot check in short form: covered, ready to hold, or short.
- **Project.** One band per yarn needed. The lot check is the largest text on the page.
- **To buy.** What the open projects cannot get from the shelf, as a list to take to the shop.
- **Settings.** Keeping it safe (it opens with the day of the last backup), nudges, length unit, sample yarn, usage
  statistics, small print.

## Primary interaction

On a project: read the sentence, press **Hold**. The stitches appear under the skeins and the free number falls.
When yarn has been worked in, **Use yarn**, touch the skeins that are gone, save. Button and spoken names say "use", never
"knit", because half the audience crochets.

Four answers lead somewhere else: **Switch lot** when a lot that covers everything turns up while part of another is only
held; **Hold these** when there is some; **Mix lots** when only that is enough; and the list **To buy**. Finishing a project
that holds yarn asks where the yarn went (Worked in, Put back), because the app cannot know. Bought it asks which lot when
both were on offer.

## Composition

Full-width bands on a felt ground, a gap of ground between them, no floating cards and no shadows. The left edge
of a band carries a round dab of the yarn's shade; the right edge carries the number. The sentence of the lot
check spans the band. A single filled button sits at the foot of a page.

## Typography

Names, numbers and the lot check are set in the platform's book serif: New York on iOS (`ui-serif`), Noto Serif on
Android (`serif`). Colour names are in its italic, as on a printed band. Small print, buttons and fields are in SF
Rounded on iOS (`ui-rounded`) and the system sans on Android. No font file is shipped: the repository bundles none
and the two system serifs already have the lining figures the counts need. Sizes: 26 masthead, 30 page title, 27 lot check, 34 free
amount on a yarn, 20 yarn name, 16 text, 13 small print. All text follows the system size; above 1.35 times, rows
stack instead of shrinking.

## Colour (semantic, light and dark)

| Token  | Light   | Dark    | Use                                                   |
| ------ | ------- | ------- | ----------------------------------------------------- |
| felt   | #EFEAF0 | #17121A | Ground behind the bands                               |
| band   | #FDFBFD | #231C27 | Bands, fields                                         |
| ink    | #2A1E2E | #F2EAF3 | Text, outlines of skeins                              |
| soft   | #64586A | #B9ABBD | Small print, edges of controls                        |
| rule   | #D3C7D7 | #40354A | Printed rules, pressed ground                         |
| madder | #A3274F | #F58BAA | The one accent: filled button, running stitch, chosen |
| onfill | #FFFFFF | #2B0A16 | Text on madder                                        |
| yes    | #23624D | #86D0B0 | One lot covers it, with a check and words             |
| short  | #87480A | #EDB264 | Not enough, with a triangle and words                 |

Twelve yarn shades fill the skeins and the dab. They are pictures of yarn, never a status, and always have an ink
outline. `tests/look.test.mjs` holds text to 4.5:1 and shapes to 3:1 in both themes and compares this table with the
code.

## Shape and density

Skeins, buttons and chips are fully round. Bands have no corners at all. Airy: one yarn takes 96 pt or more,
because the drawing is what is read. Targets are 48 pt or larger. Everything that can be pressed is drawn by one
component as a skein: wound (filled), empty (outline) or bare.

## Icons, imagery

`@foundry/icons`, regular weight, outline; madder when they can be pressed, soft when they label. App icon and store
art: a twisted skein seen from the side with a paper lot tag tied to it, drawn for this app by
`scripts/draw-art.mjs`. Empty states show an empty strip: five skeins in outline, waiting. No photographs.

## Motion and feel

Pages slide as the platform does it. A pressed control dims. Nothing else moves, so reduced motion only removes
the page slide. One success haptic when something has been saved; none on errors, none while picking.

## Important states

Empty shelf; yarn with no lots; lot with a lost label; no place or search match; project with no yarn; yarn covered;
one lot is enough; short in the lot already started; short with nothing to match; enough only if lots are mixed;
mixing allowed; finished or dropped project; amounts that a hold does not allow; nothing to buy; sample yarn on the
shelf; saved stash that cannot be read (a page of ways on, each with what it leads to; nothing is written before one is taken);
settings that cannot be read (a line on the Shelf, nudges silent until Settings is saved); a full phone; a refused restore.

## Platform differences

iOS: native stack with swipe back, SF Symbols, New York and SF Rounded. Android: system back returns from Projects and
To buy to Shelf first, Material Symbols, Noto Serif and Roboto, edge to edge. Confirmations are the system's own.

## Right-to-left, large text, screen readers

Start and end instead of left and right; strips fill from the reading edge. A strip is one element that reads "4.5
skeins, 3 held". The skein picker is an adjustable control and has step buttons as well.

## Voice

The friend who runs the yarn shop: has seen every excuse for a stash, is fond of all of them, says it once.
Do: name the yarn, the project and the number. Do not: praise, scold, use exclamation marks, emoji, or "come back"; let yarn talk;
assume wool, needles or anything the stash does not show; ask the same question twice in one group.

### Nudges

Local notifications, at most one waiting. They are offered on the project page after the first hold, never at
launch. Three kinds, each with a switch, and one time of day:

- **Short of yarn**: an open project has been short and untouched for a week. "Bracken pullover, still short. Fell Merino DK: 2 skeins
  of lot 5120. Worth a look next time you pass the shop." No urgency about lots selling out.
- **Held a long time**: yarn held by a project nobody touched for 30 days. "Plans change. Harbour cardigan was one a month ago, with 5.5
  skeins of Harbour Aran. Keep it or drop it, both are allowed."
- **Oddment**: a lot is down to less than one skein. "The last of lot 4471. Fell Merino DK, 0.4 of a
  skein. Pompoms have started with less."

What makes them more than reminders: each one is a question about a particular yarn that only the owner can answer.
Rules: 08:00 to 21:00 only, three days apart or more, not within two days of the last visit, a fortnight apart after two
that were ignored, silence after four weeks without a visit, the same subject at most once in 60 days, never the same
line twice in a row. A pending nudge is cancelled when it stops being true. Six or more lines per kind, in
`src/domain/nudgeLines.ts`. Names of yarns and projects appear on the lock screen; Settings says so.

## Review request

Three finished tasks (a need fully held, or a project finished) on three different days. Asked on the front page when
the user is idle, at most once per version and per 120 days, through `@foundry/review-request`.

## Performance budgets (none measured)

Cold launch to a usable Shelf under 1.8 s on the slowest supported phone with 300 yarns and 900 lots. Touch to visible
answer under 100 ms. Hold to saved under 150 ms. No dropped frames scrolling 300 yarns. Peak memory under 220 MB.
Download under 35 MB.

## Anti-patterns

A form with "Dye lot" and "Quantity" fields as the first thing seen. Cards in a grid. A dashboard of totals. Pie
charts. A tab bar. Green and red as the only sign of yes and no. The word "inventory".

## How it differs from its siblings

From the briefs and code of the other apps; nobody has compared running builds.

| Dimension     | Skeinlot                                           | Crateback                          | Shelfdue                                  |
| ------------- | -------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| Hierarchy     | An answer in a sentence, then the yarn behind it   | Balance per customer, longest wait | Today's dated jobs                        |
| Composition   | Edge-to-edge printed bands, masthead switch        | Stubs with perforations, one stack | Shelf labels under aisle markers, tab bar |
| Typography    | Book serif with italic colour names, rounded print | Heavy system figures, caps heads   | Heavy condensed price-ticket face         |
| Shape/density | No corners on bands, fully round skeins, airy      | Square stubs, dense two-column     | 10 pt labels, tall rows                   |
| Imagery       | Skeins drawn in their own shade with stitches      | Stacks of bars                     | Yellow sticker, date blocks               |
| Interaction   | Touch the skeins to pick an amount                 | Tap to add one, number pad         | Date keypad                               |

Furrowlot also uses a book serif, for titles only; its figures are fixed-width and its sheets are ruled ledgers.
Hatchpar's brief was not available for comparison.
