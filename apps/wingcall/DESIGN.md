# Wingcall design brief

2026-12-25. Written before the screens. Nobody has seen a screen yet, on a device or anywhere else, so every choice
below is an assumption.

## Audience and needs

A music teacher at a kitchen table three weeks before the recital, and the same teacher in a dim hall on the day, holding a
phone in one hand and a door with the other. Any age; reading glasses are likely and may be in a bag. Needs: large
times, words beside every colour, no gesture that has no button, and nothing lost if the phone rings.

## Job and success

"Will we be out of the hall on time, and who is next?" Success: the end time is the first and largest thing on the
programme; every minute between acts can be seen and explained; on the day one thumb and one button keep the clock.

## Thesis: the prompt book

A stage manager follows a prompt book: the clock down the margin, the show beside it, and a mark for every cue. Wingcall
is that page. Time is the vertical axis of the whole app, so a long act is a tall act and a stage change is a strip of
hatching between two blocks. What is usually invisible in a running order, the minutes between, is drawn.

**Signature visual: the clock timeline.** Clock times run down the left margin in a typewriter face. Acts are blocks whose
height grows with their length. A stage change is a hatched band with its minutes and its reason ("Piano to Cello +
piano"). An interval is an open space with a dashed edge.

**The unconventional choice.** Stage changes are never typed as rows. They are derived from what stands on stage before and
after, so moving an act changes the clock of everything below it while the finger is still down.

## Information architecture

One stack, no tab bar.

1. **Recitals** (home): the next one as a playbill with its date, its end time, and the whole programme as one thin
   proportional strip. Others are lines beneath. A recital that is running takes the place of the playbill.
2. **Programme**: end time and verdict, a row of checks, the timeline. Tools at the foot: Add (filled), Suggest, Papers, Run.
3. **Act / Break**: one page to write an act; length as steps and presets, setup as marked chips, needs as toggles.
4. **Suggest**: minutes saved, the reasons, the new order. Apply or leave.
5. **Run**: now, next, in the wings, one button, the drift.
6. **Papers**: programme for the audience, call sheet for backstage, text, table.
7. **Report**: planned against actual, after a run.
8. **Stage**: setups, change times between pairs, walking-on time, rest between appearances.
9. **Settings**: keeping it safe, nudges, clock, usage statistics, small print.

## Primary interaction

Drag an act by its grip. The block lifts, the others make room, and the end time at the top changes as it passes each
neighbour. Drop it and it is saved, with an Undo in the header. Without dragging: every act has Move up and Move down as
screen-reader actions, and as two buttons on the act's page.

On the day: one wide button at the bottom. It says Start, then Finish, then Start. Everything else on that screen is reading.

## Composition

A fixed margin of 74 pt holds the clock; a single vertical rule separates it from the blocks. Blocks sit flush on the rule and are
rounded on their far side only, like tabs in a ring binder. No cards in a grid, no shadows except under the lifted block.
The verdict stands on the page with no box around it. In Run, the screen is divided into three horizontal zones of falling
size: Now, Next, Wings.

## Typography

Times, lengths and counts: the platform's typewriter face (Menlo on iOS, monospace on Android), because digits must line up down a
margin. Names and pieces: the system face, semibold for people, italic for pieces, as printed programmes set titles. Sizes:
end time 44, run clock 56, act performers 17, piece 15, margin time 13, band 12. Everything follows the system text size;
blocks grow and the margin moves above the block beyond 1.5 times.

## Colour (semantic, light and dark)

| Token  | Light   | Dark    | Use                                             |
| ------ | ------- | ------- | ----------------------------------------------- |
| page   | #F2F4F1 | #0E1417 | Ground                                          |
| sheet  | #FFFFFF | #182126 | Blocks, fields                                  |
| ink    | #12201F | #E9F0EE | Text                                            |
| pencil | #50605E | #A3B3B0 | Margin times, secondary text, edges of controls |
| line   | #C6D0CC | #324046 | Rules, hatching ground                          |
| cue    | #0A5F59 | #5FD3C4 | The one accent: primary action, now             |
| oncue  | #FFFFFF | #06201D | Text on cue                                     |
| late   | #A8321C | #FF9C82 | Over time, clash; with a symbol and a word      |
| wait   | #7A5200 | #EDBE5A | Worth a look, in the wings; symbol and word     |

Eight gels tint the edge of a block by setup. They help the eye find groups and never carry the meaning: the setup's name is always
written in the block. A test compares this table with the code and computes the contrast of every pair (text 4.5:1, shapes 3:1).

## Shape and density

Blocks: 0 on the rule side, 12 on the far side. Buttons: 14. Chips: 10. Minimum target 48 by 48. An act of one minute is
72 pt tall and every further minute adds 9 pt, up to 220 pt: the relation is read at a glance and a ten-minute sonata does not
push everything else off the page. Beyond the cap a block shows the "more" symbol, and its length is written in it as always.

## Icons and imagery

`@foundry/icons`, regular weight, outline; filled only for a done act. New symbols for this app: music, piano, microphone, grip, move up, move
down, cup, trophy, megaphone, finish flag. App icon: two stage curtains' edges with a clock hand between them, drawn from
code by `scripts/draw-icons.mjs`. Empty states show three empty blocks on the rule, waiting. No photographs, no people.

## Motion

The lifted block follows the finger on the UI thread; neighbours slide 160 ms. A tick of haptic when it passes a neighbour, one
success haptic when a run is finished or a suggestion applied. With reduced motion the neighbours jump instead of
sliding. Nothing else moves; the run clock changes its digits without animation.

## Important states

No recital; recital with no acts; acts without a length (counted at a guess, the end time says "about"); target met,
exactly met, missed; no target; programme past midnight; nothing better to suggest; run not begun, playing, over length, between
acts, act skipped, last act done; run left open for hours; recital locked while it runs; a recital that could not be read
(put aside, the others open); full phone; refused restore; sample recital.

## Platform differences

iOS: native stack with swipe back, system date picker, SF Symbols. Android: system back, Material pickers, edge to edge. Leaving an act page
with changes asks first on both. The share sheet and the confirmations are the system's.

## Right-to-left, large text, screen readers

Start and end, never left and right; the margin follows the reading edge. Clock times stay left-to-right. A block reads as one
element: "Act 4 of 20, 4:12 pm, Ada Sample, Sonatina, 3 minutes, Piano, pinned", followed by its actions. A band reads
"Stage change, 1 minute 30, Piano to Cello + piano".

## Voice

A stage manager on a headset: calm, exact, a little dry, on your side. Short sentences. Do: numbers, the clock, the
hall, the piano stool. Do not: exclamation marks, praise, guilt, music puns, "come back", the name of a student outside the app.

### Return nudges

Local notifications, offered after the first recital of the teacher's own has a real programme (three acts with lengths), never at launch.
Three kinds, each with a switch, one time of day for all:

- **Missing lengths** (`lengths`): a recital within 21 days has acts without a length. "Nine days to Winter recital. 4 acts have no
  length yet, so the end time is a guess."
- **Over time** (`over`): a recital within 21 days ends past its target. "Winter recital ends 8 min past your target. That is one
  interval, or one very long sonata."
- **The day after** (`after`): a recital was run and its report has not been opened. "The hall is quiet again. Winter recital:
  ended 6 min later than planned. The page shows where the minutes went."

What makes them more than reminders: each carries one figure the teacher's own programme produced, and each is only true for that programme on
that day. **No student is ever named**; the name of the recital is, and Settings says so.
Rules: 09:00 to 20:00; at the hour the app is usually opened, or a chosen hour; at most one a day and at least three days apart
(the day-after note may come after one day); a week apart after two ignored in a row; none on the day of a recital; none after 21 days without a
visit; the same line never twice in a row. Up to three are planned ahead, and all are planned again after every change, so one that stopped being
true is gone. Lines are in `src/domain/nudgeLines.ts`, at least six per kind.

## Review request

Completion event: a real recital run to its end, or a programme or call sheet of a real recital handed to the share sheet. Never the sample. Policy
from `@foundry/review-request`: three completions on three days, once per version, once per 120 days. Asked only on the Recitals page at
rest, never while a recital is running or on the day of one.

## Performance budgets (none measured)

Cold launch to a usable Recitals page: under 1.8 s p90 on the slowest supported phone with 20 recitals of 40 acts. Touch to visible answer: under
100 ms. Drag: no dropped frames at 60 Hz with 40 acts. Tap in Run to saved: under 100 ms. A suggestion for 40 acts: under 400 ms.
Peak memory under 220 MB. Download under 35 MB.

## Anti-patterns

A table of rows with a time column. A stopwatch as the hero. Typing a gap as its own row. Red and green as the only sign. A wizard. Treble clefs,
red velvet, spotlights. The word "event". Student names on a lock screen.

## How it differs from its siblings

From the briefs and code of the other apps; nobody has compared running builds.

| Dimension     | Wingcall                                                    | Crateback                           | Skeinlot                                         |
| ------------- | ----------------------------------------------------------- | ----------------------------------- | ------------------------------------------------ |
| Hierarchy     | One predicted time and its verdict, then the page behind it | Balance per customer, longest wait  | An answer in a sentence, then the yarn behind it |
| Composition   | A clock margin with blocks on a vertical rule               | Stubs with perforations, one stack  | Edge-to-edge printed bands, masthead switch      |
| Typography    | Typewriter times, italic piece titles                       | Heavy system figures, caps heads    | Book serif, rounded print                        |
| Shape/density | Height means duration; tabs rounded on one side             | Square stubs, dense two-column form | Bands without corners, round skeins              |
| Imagery       | Hatching for stage changes, setup gels                      | Stacks of bars                      | Skeins with stitches                             |
| Interaction   | Drag to reorder with the clock changing; one-button run     | Tap to add one, number pad          | Touch the skeins to pick an amount               |
