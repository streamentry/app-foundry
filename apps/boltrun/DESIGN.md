# Boltrun design brief

2026-12-25. Written before the screens. Nobody has seen a screen, on a device or anywhere else, so every choice below
is an assumption.

## Audience and needs

Somebody who re-covers furniture for a living, or nearly. They stand at a frame with a tape in one hand, or at a table
with shears. Chalk on the fingers, reading glasses pushed up, a customer waiting for a price. They think in width by
height, in repeats and in yards. Needs: entry with one thumb and no keyboard, numbers written as a tape shows them,
nothing that depends on telling two tints apart, and a drawing that can be followed while cutting.

## Job and success

"How much do I order, and how do I cut it?" Success: a 12-piece armchair entered and a length to order on screen in
under 2 minutes; every piece found on the roll from the sheet without a question. If a job cannot be laid, the screen
names the piece and the reason.

## Thesis: chalk on a cutting table

The app is a table with a roll on it. The cloth lies between two tape edges, pieces are chalked onto it to scale, and a
number is only ever a reading on that tape. The one thing worth ordering, the length, is the largest thing on every page
that has it, and the drawing below it is the reason for it.

**Signature visual: the roll.** Repeat lines run across it as thin chalk lines, a ring marks the middle of each motif, and
every piece carries its number, its name and the chalk mark of its part of the furniture. Lists and worksheets show the
same roll lying on its side, small, as the picture of the job. Nothing else in the app is decorative.

**Signature interaction:** pinch and drag the roll, touch a piece, and it says why it lies there: motif in the middle,
top edge on a repeat line, same part of the pattern as its twin.

**The unconventional choice.** Lengths are never typed on a keyboard. A tape pad has the digits and the eighths of an
inch as keys, with a sixteenth that can be laid on top, because that is how a length is read off a tape. It also means
that no length can be typed that the app would have to refuse as unreadable.

## Information architecture

One stack, no tab bar.

- **Jobs** (home). Each job is a strip: its length to order, its name and stage, its roll lying on its side. A switch
  shows open jobs or cut ones.
- **New job.** Eight kinds of furniture, each drawn as the pieces it is made of, and an empty table. A preset fills in
  typical sizes, and every one of them says "typical" until it is changed or confirmed.
- **Worksheet.** The length to order, the cost, the roll. The two runs side by side when the cloth allows both. Then the
  pieces, the cloth, welt and allowances, and the stage of the job.
- **Roll.** The signature screen. Up the roll or railroaded, pan, pinch, touch. The same as a list for anybody who would
  rather read it.
- **Cut sheet.** What to order, the cutting order, and the ways out: PDF, text, CSV.
- **Piece, Cloth, Extras.** One editor each. **Settings.**

## Primary interaction

New job, pick "Armchair", hold the tape to the chair, touch a piece, press the digits, Save. The length on the worksheet
follows every change. Then open the roll, compare the two runs, share the sheet.

## Composition

The page is the table: no cards, no shadows. Rows are divided by hairlines and hang from a tape edge at the top of the
worksheet. The roll bleeds to both sides of the screen. One filled button stands at the foot, in tape yellow.

## Typography

Figures and titles in a geometric face as printed on tapes: Futura on iOS, the system sans in medium weight on
Android. Text in the system face. No font file is shipped. Fractions are stacked, as on a tape: a small numerator
over a small denominator beside the whole number. Sizes: 52 for the length to order, 30 for the length on a job strip,
24 page headings, 17 names, 15 text, 13 small print. All of it follows the system text size; above 1.4 times, things
that stand side by side go below each other.

## Color (semantic, light and dark)

| Token  | Light   | Dark    | Use                                                     |
| ------ | ------- | ------- | ------------------------------------------------------- |
| table  | #E8EDEF | #10191F | The page                                                |
| cloth  | #FBFCFC | #1C2932 | The roll, fields, the pad                               |
| ink    | #13212C | #EDF2F4 | Text, outlines of pieces                                |
| chalk  | #51616D | #A9B8C1 | Small print, idle symbols, repeat lines                 |
| line   | #BECAD1 | #35464F | Hairlines, pressed ground                               |
| tape   | #F3C22F | #F3C22F | The filled button, the tape edge, what is chosen        |
| ontape | #13212C | #13212C | Text and ticks on tape                                  |
| link   | #15597F | #8CC8EA | Things that can be pressed and are not filled           |
| good   | #1F6245 | #83D2AA | Done, saves cloth; always with a symbol and a word      |
| stop   | #A02A1E | #FF9E8F | Cannot be laid, delete; always with a symbol and a word |

Seven tints fill the pieces, one per part of the furniture. They are a help and never the only sign: each part also has
a chalk mark of its own and its name in words. `tests/looks.test.mjs` computes every pair and compares this table with
the code.

## Shape and density

Square, because cloth is cut square: pieces, fields and buttons have corners of 2 at most, only the motif ring is round.
Dense: a piece takes one row of 56 pt. Touch targets are 48 pt or larger, on the roll as large as the piece is drawn;
the list is there for pieces that are smaller.

## Icons and imagery

`@foundry/icons`, regular weight, in link where they can be pressed and in chalk where they label. The chalk marks
(ring, bar, cross, double bar, dot, diamond, corner) are drawn for this app from plain shapes. App icon: a roll seen from
above, a tape edge along its side, two chalked pieces and a motif ring, drawn by `scripts/draw-mark.mjs`. No photographs
and no illustrations. Empty states show an empty roll with its repeat lines.

## Motion and feel

The roll follows the fingers and glides to a stop. That is the only motion of our own. With reduced motion it stops where
it is let go, and pages change without a slide. One light haptic when a piece on the roll is picked, one success haptic
when a job reaches a new stage. None on errors, none on the keys of the pad.

## Important states

No jobs; none cut yet; a job without pieces; typical sizes; a piece too wide, one that cannot be centered, one that
cannot start on a repeat line; the other run is shorter; ordered, but the job has grown since; too many repeat lines to
draw; cloth without a repeat; the most pieces a job can have; a job that cannot be read (the others open, the damaged one can be
sent out as a file); storage that will not open; written by a newer version; a full phone; a refused backup; nudges
switched off by the phone; no share sheet.

## Platform differences

iOS: native stack with swipe back, SF Symbols, Futura. Android: system back, Material Symbols, Roboto Medium, edge to
edge. Confirmations are the system's own.

## Right-to-left, large text, screen readers

The page mirrors. The roll does not: its left edge is the left edge of the cloth. Every piece on the roll is a button that
reads its number, name, size, place and reason; zoom has buttons; the list says the same without the drawing. Lengths
are read as "24 and 1 half inches".

## Voice

The older colleague at the next bench. Has ruined enough cloth to be careful, and says so once. Do: name the job and the
number, prefer a tape to an opinion, allow a no. Do not: cheer, scold, use exclamation marks or emoji, hurry anybody,
say anything about customers or suppliers that the worksheet does not know.

### Nudges

Local notifications, offered on the worksheet once a job has been quoted, never at launch. Three kinds, each with a
switch, and one time of day:

- **Quoted, not ordered**, after 4 days. "Armchair for Lena: yes, no, or silence? The quote has been out for 6 days. The
  worksheet says 9 5/8 yd."
- **Ordered, not cut**, after 10 days. "Measure the roll before Armchair for Lena. You ordered 9 5/8 yd. A minute with
  the tape is cheaper than a short back panel."
- **Typical sizes left**, 3 days after a draft was last touched. "Tape first, price second. Armchair for Lena still has 4
  typical sizes in it."

What makes them more than reminders: each one is a loose end that the app found in the owner's own worksheet, with the
number that hangs on it. No date is ever asked for or used, so none can fire about a plan somebody forgot.

Rules, in `src/core/nudge.ts`: between 8:00 and 20:59, not within 2 days of a visit, at most 3 waiting, the gap between
two starts at 3 days and doubles within a series and for each one ignored, none after 4 ignored in a row until a nudge
setting is touched (Settings says so and has a button for it), none from the 21st day after the last visit, the same job about the same thing once in 45 days.
A job that cannot be laid, or that needs more than was ordered,
causes no nudge to cut it. Everything waiting is thrown away and worked out again at every visit and every change. Lines, six or more a kind, in
`src/core/lines.ts`, take turns. Names of jobs appear on the lock screen; Settings says so.

## Review request

A job marked as cut for the first time is a finished job. After three of them on three different days the native request
may appear on the Jobs page when nothing is being done, at most once per version and per 120 days, through
`@foundry/review-request`. Never on the worksheet, never after an error.

## Performance budgets (none measured on a device)

| What                                                      | Budget       |
| --------------------------------------------------------- | ------------ |
| Cold launch to a usable Jobs page, 300 jobs               | under 1.8 s  |
| Key on the pad to the figure on screen                    | under 50 ms  |
| Save a piece to the new length, 20 pieces                 | under 100 ms |
| The same with 150 pieces, both runs                       | under 600 ms |
| Frames dropped while dragging or pinching a 30-piece roll | under 1%     |
| Peak memory                                               | under 220 MB |
| Download size                                             | under 35 MB  |

## Anti-patterns

A form with "Width" and "Length" boxes and a Calculate button. A total without the drawing that proves it. Cards in a
grid of equal weight. Decimal inches. A pattern preview that shows a pretty print instead of where the repeat falls.
Calling the layout optimal. Red and green as the only sign. Yardage for a preset without the word "typical".

## How it differs from its siblings

Judged from briefs and code; nobody has compared running builds. The rivals are compared in `BRIEF.md`.

| Dimension             | Boltrun                                               | Skeinlot                           | Crateback                         |
| --------------------- | ----------------------------------------------------- | ---------------------------------- | --------------------------------- |
| Information hierarchy | A length, then the drawing that proves it             | An answer in a sentence            | Longest wait first                |
| Screen composition    | A table with a drawn roll that bleeds to both edges   | Printed bands, three-word masthead | Perforated stubs, two-column slip |
| Typography            | Geometric tape figures, stacked fractions             | Book serif, italic color names     | Heavy system figures, caps heads  |
| Shape and density     | Square, hairlines, dense                              | Fully round, airy                  | Square stubs, dense               |
| Imagery               | Pieces to scale, stitches, motif rings, chalk marks   | Skeins in their shade              | Stacks of bars                    |
| Motion, interaction   | Pan and pinch, touch to ask why, a pad with fractions | Touch the skeins                   | Tap to count, number pad          |

Crateback also has a pad for whole numbers. Boltrun's has fractions of an inch and stands on the page instead of opening
from a long press.
