# Coreturn design brief

2026-12-25. Written before any screen code. Nobody has seen a screen, on a device or anywhere else, so every choice
below is an assumption.

## Audience and needs

A mobile mechanic or the owner of a small repair shop. Standing at a parts counter with a new alternator under one
arm, or at the back of the van at six in the evening. One hand, black fingers, poor light or hard sun, often no signal.
They think in parts, counters and dollars. Needs: big targets, few words, figures that read at arm's length, nothing
that depends on telling colors apart.

## Job and success

"How much of my money is sitting in old parts, and which of them do I have to take back first?" Success: the money
figure is the first thing on the first screen; the list for one counter is one touch from there; a new core is logged
in under 15 seconds (not measured).

## Thesis: the core tag

Workshops tie a tag to an old part so that nobody throws it out. Coreturn is a row of those tags. A tag has a rounded
end with an eyelet, a square end with a tear line, and on the stub behind the tear line stands the one number that
changes every day: the days left. When a part is dealt with, the tag moves to the next bin, and in the end it leaves
the board.

**Signature visual: the hazard bar.** All the money that is out is drawn as one bar. The part of it that is at risk is
painted in the black and yellow slanted stripes of a workshop floor. It is exact to the pixel, and it is a pattern, not
a color: it reads the same in grayscale.

**The unconventional choice.** The app opens on money, not on a list of things, and one of its three bins is for parts
that are already gone. A returned core is not done until the credit has been seen. Every other list of things to return
would tick it off at the counter.

## Principles that should outlast the look

1. Money first, then deadlines, then parts.
2. A core is in exactly one place.
3. The app never says that money came back. The owner says so.

## Information architecture

No tab bar. One board and pages on top of it.

- **Board** (home). A dark slab from edge to edge at the top: money still out, the hazard bar, the sum at risk. Hung
  under it, three bins side by side: **On the job**, **In the van**, **Awaiting credit**, each with its count and its
  sum. The chosen bin's tags hang below. Foot: **Log core**, and **Drop-off** beside it while the van holds
  anything.
- **Log core.** Counter, part, charge, day, window. In the order in which it is printed on the receipt.
- **Core.** The tag, large. One button for the next step. Under it the trail: the days on which it was bought, pulled,
  handed over and closed.
- **Drop-off.** Cores in the van by parts counter, the counter with the tightest window first. Every core has a tick.
  One button per counter hands over what is ticked there.
- **Hand over**, **Credit**, **Lost**: one short page each.
- **Suppliers.** Window in days, what is open there, the statement as text.
- **Closed.** Credited and lost cores by year, with sums per supplier.
- **Settings.** The backup is not restored from a dialog: a page shows the board that goes above the board that comes.
- **Store pictures** lead with the slab, the three bins and the drop-off run, in that order, never with a list or a
  statement.

## Primary interaction

Each tag carries its own next step as a button at the foot of the tag: _In the van_, _Hand over_, _Credited_. Moving a
part to the van takes one touch and no page. A strip under the bins says what moved and offers Undo.

## Composition

The slab is full width and has no corners. The bins hang from its lower edge like trays; the chosen one is joined to the
board below it and carries a thick bar on top. Tags have the full width of the page less the margin, one under the
other, and never sit side by side on a phone. The stub is a fixed column at the trailing edge, so the days line up down
the page and can be read without reading the parts.

## Typography

Figures and part names lean: the platform's heaviest sans in italic (Avenir Next Heavy Italic on iOS, `sans-serif-black`
italic on Android), like the number on a race car or the lettering on an oil can. Everything else is the system sans,
upright. No capitals for whole words, no serif, no fixed-width face. No font file is shipped. Sizes: 46 money out, 30
days on a large tag, 26 days on a tag, 20 part names, 16 text, 13 small print. Everything follows the system text size;
above 1.35 times, bins become rows and the stub moves under the tag instead of shrinking.

## Color (semantic, light and dark)

| Token   | Light   | Dark    | Use                                             |
| ------- | ------- | ------- | ----------------------------------------------- |
| floor   | #DDE2E5 | #0E1113 | Ground behind the tags                          |
| tag     | #FBFCFC | #1C2226 | Tags, fields, the chosen bin                    |
| ink     | #14191C | #EEF2F4 | Text                                            |
| dim     | #48535A | #A9B4BA | Small print, tear lines, edges of controls      |
| line    | #B9C2C7 | #3A444A | Quiet rules                                     |
| slab    | #14191C | #262E33 | The slab at the top and the page headers        |
| onslab  | #F4F7F8 | #F4F7F8 | Text on the slab                                |
| slabdim | #B4BFC5 | #B4BFC5 | Small print on the slab                         |
| hazard  | #FFC629 | #FFC629 | The main button, the stripes, money on the slab |
| onfill  | #14191C | #14191C | Text on hazard, the dark stripes                |
| late    | #A3211A | #FF9C8F | Window over: with a warning symbol and the word |
| soon    | #734600 | #FFCB4D | Window ending: with a clock symbol and the days |
| good    | #17593B | #82D4A7 | Credited: with a check and the word             |

Yellow on a pale floor has no edge, so everything filled with hazard has a 2 pt ink outline in the light theme.
`tests/look.test.mjs` computes every pair in both themes (4.5:1 for text, 3:1 for symbols and edges that carry meaning)
and compares this table with the code.

## Shape and density

A tag: 26 pt corners at the eyelet end, 4 pt at the stub end. Buttons and fields: 8 pt. Bins: 0 at the top, 8 at the
bottom. No shadows. Medium density: a tag takes about 120 pt. Targets are 48 pt or more, the main button 56.

## Icons and imagery

`@foundry/icons` only, semibold next to figures, regular elsewhere. One meaning each: wrench = on the job, truck = in
the van, receipt = awaiting credit, storefront = a supplier, warning = window over, clock = window ending. App icon
and store art: one yellow tag with an eyelet and a wire, black stripes on the stub, on near-black; drawn for this app by
`scripts/draw-tag.mjs`. Empty bins show an untied tag in outline. No photographs, no pictures of parts.

## Motion and feel

Pages move as the platform moves them. A pressed control sinks by dimming. Nothing else moves, so reduced motion only
removes the page transition. One success haptic when a step has been saved; none on errors.

## Important states

First start; a bin with nothing in it; every bin empty with closed cores behind it; window over; window ending today; no
window given; a supplier without a window; a core returned long ago without a credit; a credit smaller than the charge;
a core that is refused at the counter; steps taken back; a supplier that cannot be deleted because cores hang on it;
saved data that cannot be read, in part or in whole; a full phone; a refused restore; no permission for notifications.

## Platform differences

iOS: native stack with swipe back, SF Symbols, Avenir Next, inline calendar. Android: system back, Material Symbols,
Roboto Black, the system date dialog, edge to edge. Confirmations are the system's own on both.

## Right-to-left, large text, screen readers

Start and end instead of left and right, so eyelets and stubs swap ends. A tag is one element that is read as a sentence
("Alternator, Northside Parts, 45 dollars, 3 days left"), followed by its button. The hazard bar is read as its two
sums. Bins are tabs with a selected state.

## Voice

The old hand behind the parts counter. Has seen every excuse for a missing core and does not hold any of them against
you. Do: name the part, the counter and the sum. Do not: exclamation marks, emoji, blame, hurry, "come back", advice
about law or tax.

### Nudges

Local notifications only. Offered once, on the board, after the first core has been logged: "Want a word before a window
ends?" Nothing is scheduled before a yes. Three kinds, each with its own switch, and one time of day.

- **Window ending** (`window`): an old part that has not gone back, inside the owner's warning period.
- **Riding along** (`van`): cores for one counter that have been in the van for four days or more.
- **Credit not seen** (`credit`): a core handed over longer ago than the owner's waiting time, with no credit entered.

What makes them more than reminders: each names one old part, one counter and one sum, taken from the owner's own tags,
and the credit nudge is about something that no receipt and no calendar will ever bring up.

`{left}` is "today", "tomorrow" or "in 3 days". The pools as they stand in `src/logic/nudge-lines.ts`, written by hand:

Window ending

1. "{part}, {sum}" / "{supplier} takes it back until {date}. After that it is scrap you paid for."
2. "The old {part} is still here" / "Its window at {supplier} ends {left}. {sum} rides on it."
3. "{sum} with a date on it" / "One {part}, due at {supplier} by {date}."
4. "Check under the bench" / "The {part} for {supplier} has a window that ends {left}."
5. "Your tag says {date}" / "Old {part} back to {supplier}, {sum} back to you."
6. "{supplier}, {left}" / "Last day on the tag for the {part}. {sum}."
7. "One old {part}, looking for a ride" / "{supplier} wants it by {date}. You want the {sum}."
8. "The new {part} works, then?" / "Good. The old one is worth {sum} at {supplier} until {date}."

Riding along

1. "{sum} is riding with you" / "{cores} for {supplier}. In the van since {since}."
2. "Going past {supplier}?" / "{cores} in the van for them. {sum}."
3. "The van is not a shelf" / "{cores} for {supplier}, worth {sum}, and {days} on the road so far."
4. "{supplier} has your {sum}" / "You have {cores} of theirs. Fair swap."
5. "What rattles back there?" / "Since {since}: {cores} for {supplier}. {sum}."
6. "Same load as on {since}" / "{cores}, still for {supplier}, still {sum}."
7. "A lighter van, {sum} heavier wallet" / "{cores}, one stop: {supplier}."
8. "{days} of free delivery" / "{cores} for {supplier}. The fare is {sum}."

Credit not seen

1. "Did {supplier} pay up?" / "The {part} went back on {date}. No {sum} on the tag yet."
2. "{sum}, somewhere" / "{supplier} has had the {part} for {days}. Look at the statement."
3. "One line to look for" / "Core credit, {part}, {sum}. Handed over {date} at {supplier}."
4. "Quiet over at {supplier}" / "{part} returned {date}, credit not entered. It may be on the statement."
5. "Part gone, money not here" / "{part}, {supplier}, {days} ago. {sum} is still open."
6. "Worth one phone call" / "{supplier}, about the {part} from {date}. {sum}."
7. "They have the {part}" / "You have a tag that says {sum}. {supplier}, handed over {date}."
8. "A tag still hangs here" / "{part}, back at {supplier} for {days}. Take it down once you see the {sum}."

Rules: 08:00 to 20:00 only; never two on a day; two days apart at least for a window and four for the rest; the gap
grows with each nudge that was not answered by opening the app; the same tag or supplier at most once in ten days; never
the same line twice in a row. **The last word:** the nearest window always gets a nudge the day before it ends, whatever
the gaps say, unless one of its last two days had one. A core whose window is over is left out of "Riding along", because
its money is no longer to be had by the owner's own dates.

Three weeks after the last visit "Riding along" stops, and a credit that was asked about before is not asked about again.
Only what has a date still speaks: a window that ends, a credit that comes due. Because nothing can change while the app is
closed, up to three nudges are planned ahead, and they are the end of it: after them the phone stays quiet until the next
visit. All of them are taken back and planned again whenever something changes. The lock screen shows parts, suppliers
and sums, never the job note; Settings says so.

## Review request

Completed task: a hand-over saved, or a core closed, whether credited or lost. Asked on the board, at rest, through
`@foundry/review-request`: three tasks on three days, once per version and per 120 days. Never while a question or a
moved strip is showing.

## Anti-patterns

A form with eight empty boxes as the first thing seen. Three equal cards with totals. A tab bar. Red and green as the
only sign of late and paid. The words "asset", "inventory" and "deposit ledger". A tag that says "Done" when only the
part is gone. Suggested core prices.

## How it differs from its siblings

From the briefs and code of the other apps. Nobody has compared running builds.

| Dimension     | Coreturn                                             | Crateback                                  | Skeinlot                            |
| ------------- | ---------------------------------------------------- | ------------------------------------------ | ----------------------------------- |
| Hierarchy     | One sum of money, then deadlines per part            | Balance per customer, longest wait first   | An answer in a sentence per project |
| Composition   | Dark slab with three bins hung under it, then tags   | Perforated stubs, total pinned at the foot | Printed bands edge to edge          |
| Typography    | Heavy leaning sans for figures and part names        | Upright stencil counts, capitals as heads  | Book serif with italic color names  |
| Shape/density | Tags round at one end, square at the other, stub     | Square rows, dense two-column form         | No corners on bands, pill controls  |
| Imagery       | Hazard stripes for money at risk, eyelets            | Stacks of bars                             | Skeins drawn in their own shade     |
| Interaction   | One touch moves a tag to the next bin; ticks per run | Tap to count out and back, number pad      | Touch the skeins to pick an amount  |

## Usage statistics and privacy

`<TelemetryProvider>` wraps the root in `app/_layout.tsx`. The switch stands in Settings under "Your data". One event,
`feature_used`, with constant feature names, never a sum, a part or a counter. Privacy wording from `docs/TELEMETRY.md`.

## Usability targets (none measured)

Five mechanics, unaided: four of five log a core in under 15 seconds from the board at the second try; all five find what
goes back to one counter in two touches; nobody believes that Hand over means that the money has arrived.

## Performance budgets

Devices (assumed): iPhone SE (3rd generation) and Pixel 6a. Data: 60 suppliers, 150 open and 3,000 closed cores. Flow:
open, log a core, move one to the van, hand over three, scroll Closed. The app is opened at a counter with somebody
waiting, so the start matters most. Nothing has been measured.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 220,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 120,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 260,
    "downloadMiB": 45
  }
}
```

## Design review evidence

None. See `QA.md`.
