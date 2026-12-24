# Hireshot design brief

2026-12-25. Written before any screen code. Nobody has seen a screen on a device, so every choice below is an
assumption until somebody has.

## Audience and needs

Someone who hires a machine for a job and has to give it back: a landscaper with a mini excavator, a weekend renovator
with a floor sander, a camera operator with a lens kit. They stand in a hire yard with gloves on, in hard sun or at dusk,
often without signal, and somebody is waiting for the keys. Needs: one big target at a time, few words, state that does
not depend on color, everything reachable with one thumb while the other hand holds a gate open.

## Job and success

"Show that it came back the way it went out, or show exactly what changed." Success: every picture taken at pick-up has
a picture from the same place at return, and both can be put on one page. Targets are in `BRIEF.md`; none is measured.

## Thesis: the pair

A single picture says little. Two pictures from the same spot say what changed. So the unit of this app is not the
picture and not the hire: it is the **pair**, two frames joined by a thin gutter, **out** on the leading side and
**back** on the trailing side. Until the second picture exists, its frame is there, empty and dashed. An unfinished
return looks unfinished.

**The unconventional choice.** At return the camera shows the past. The outgoing picture lies as a ghost over the live
view, and the user moves until the two agree. A ghost that lies crosswise, because the phone's
rotation is locked, can be turned by a quarter. No arrows, no score, no "good match" badge: the eye is better at it.

## Principles that should outlast the look

1. Pictures are the content. Everything else is a label on a picture.
2. Out and back always stand on the same sides and in the same two colors, with the word beside them.
3. The app shows; it never judges damage and never says that something is proven.
4. A picture is never replaced or removed without the user asking for it.

## Information architecture

No tab bar, no dashboard, no totals.

- **Hires** (home). Every hire is a strip of its own pictures, edge to edge, under its name. Order: still out (nearest
  return first), deposit open, closed.
- **Hire.** The pairs, one under the other. One button for what comes next.
- **Walk-round.** The camera, full screen. Same screen for going out and coming back; coming back adds the ghost.
- **Pair.** Two frames large, or one frame that flips while it is held. "Changed" and a note.
- **New hire**, **Picture details**, **Skip**, **Deposit**, **Settings**, **Restore**: short pages.

## Primary interaction

One thumb on the shutter. After a picture the walk-round moves to the next view by itself. A strip of slots along the
bottom shows which views are filled; touching a filled slot shows its picture with **Retake**. Meter and fuel views
wait for a reading before they move on.

## Composition

Home and Hire have no cards. Strips and pairs run from edge to edge; text sits in the margin column between them. The
walk-round is black in both themes, like every viewfinder, with the frame at 3:4 (4:3 when the phone is on its side) so
that the preview, the saved picture and the ghost have the same shape. In landscape the controls move to the trailing
side.

## Typography

Names of things and views are condensed and bold, like the fleet number stencilled on a machine (Helvetica Neue
Condensed Bold on iOS, `sans-serif-condensed` bold on Android). Everything else is the system sans. No font file ships.
Sizes: 30 hire name, 22 view name on the finder, 20 strip title, 16 text, 13 small print. Counts such as "5 of 8" use
tabular figures. All text follows the system size; above 1.35 times, two columns become one.

## Color (semantic, light and dark)

| Token  | Light   | Dark    | Use                                                   |
| ------ | ------- | ------- | ----------------------------------------------------- |
| ground | #F4F4F2 | #0D0E0F | Behind everything                                     |
| sheet  | #FFFFFF | #1A1C1E | Fields and chips                                      |
| ink    | #16181A | #F1F2F2 | Text                                                  |
| dim    | #51565A | #ACB2B5 | Second line, small print                              |
| rule   | #C9CCCD | #35393B | Quiet lines                                           |
| edge   | #767C80 | #7C8387 | Edges of fields, chips and empty frames               |
| out    | #0B5C7A | #6FC3E3 | Going out: the word, its arrow, the edge of a frame   |
| back   | #B4380F | #FF9A73 | Coming back: the word, its arrow, the edge of a frame |
| fill   | #16181A | #F1F2F2 | The one main button                                   |
| onfill | #FFFFFF | #16181A | Text on it                                            |
| alert  | #A01C1C | #FF9D97 | Overdue, delete: with a symbol and a word             |
| good   | #1F6B3F | #86D3A0 | Closed: with a check and the word                     |

The finder uses white and #C4C9CB on black in both themes, and its main button is white there. `tests/look.test.mjs` computes the pairs (4.5:1 for text, 3:1
for edges and symbols) and compares this table with the code.

## Shape and density

Pictures have square corners, because a rounded corner hides a corner of the machine. Controls have 12 pt corners, the
shutter is a circle of 76 pt. The gutter of a pair is 3 pt. Targets are at least 48 pt, the main button 56. Loose
density: one pair fills a phone's width.

## Icons and imagery

`@foundry/icons` only. Outbound arrow = going out, inbound arrow = coming back, camera = take, swap = changed, banknote
= deposit. The imagery is the user's own. App icon: a small white digger in a white viewfinder frame, and a second, orange
frame slightly out of line behind it, on blue, drawn by `scripts/draw-icon.mjs`. Empty home: an empty pair, two dashed frames. The pictures
for store screenshots are drawn by `scripts/draw-demo.mjs`; nothing is copied or bought.

## Motion and feel

Nothing slides or fades by itself. The flip in a pair is instant, because the jump is what makes a change visible.
Pressed controls dim. Page transitions are the platform's; with reduced motion there are none. One light haptic when a
picture is saved, one success haptic when a walk-round is finished; none on errors.

## Important states

No hires; camera permission not asked, refused, refused for good; no camera on this device; camera failed to start; a
picture that could not be saved; storage full; a walk-round left half way; a hire without a due time; overdue; a view
skipped at return; a picture file that has gone missing; pictures cleared; deposit short or kept; records that cannot be
read; a refused backup; notifications refused.

## Platform differences

iOS: native stack with swipe back, SF Symbols, inline date picker, Settings opened for a refused camera. Android: system
back, Material Symbols, date and time dialogs, edge to edge. Confirmations are the system's own.

## Right-to-left, large text, screen readers

Start and end, never left and right, for the interface; out stays the first frame in reading order. View names such as
"Left side" mean the machine's left. A pair is read as one sentence ("Front. Out 25 Dec, 8:10 AM. Back not taken."). The
flip has a button as well as the hold. The ghost is decoration for a screen reader; the name and state of the view are
announced instead.

## Voice

The person at the yard who hands you the straps before you ask. Short, dry, on your side, never against the hire firm.
Do: name the thing, the firm, the number of views. Do not: exclamation marks, emoji, blame, hurry, "evidence", "proof",
"protect yourself", anything about law.

### Nudges

Local notifications only. Offered once, on the hire's page, after the first finished walk-round: **Nudge me**, or a
cross. Nothing is scheduled before that. In Settings each kind answers the question "when", and Never is one of the
answers; one time of day holds for all.

- **Due back** (`due`): the day before the return, with the number of views still to match.
- **Deposit open** (`deposit`): a returned hire whose deposit is still open after the user's number of days.
- **Old pictures** (`clear`): a closed hire whose pictures have not been needed for 90 days, with the space they take.

What makes them more than reminders: the first comes with the exact walk that is waiting, the second asks about money
nobody else will mention, and the third offers to throw our own data away.

The pools as they stand in `src/core/lines.ts`, written by hand:

Due back

1. "{thing} goes back tomorrow" / "{views} to match. The pick-up pictures are ready to line up."
2. "Tomorrow, same angles" / "{thing}, {views}, the same way as on {date}."
3. "One more lap tomorrow" / "{thing} is due at {firm}. {views} to match, then the keys."
4. "Before the tailgate goes up" / "{thing} leaves tomorrow with {views} still unmatched."
5. "Fuel, mud, pictures" / "{thing} is due tomorrow. Here it is {views}, the rest is up to you."
6. "Leave ten minutes early" / "{thing} back to {firm} tomorrow, {views} to line up first."
7. "{firm}, tomorrow" / "{thing} wants to be seen from {views} once more."

Deposit open

1. "{firm} and your {sum}" / "{thing} went back on {date}. No refund marked yet."
2. "Did {sum} land?" / "Deposit for {thing}, returned {date}. Mark it and this goes quiet."
3. "{days} of quiet about {sum}" / "{thing} is back at {firm}. Your account knows more than I do."
4. "A deposit is a loan you made" / "{sum} to {firm}, {days} since {thing} went back."
5. "{thing} went back. Did {sum}?" / "Handed over on {date}, deposit still open here."
6. "One line to look for" / "{firm}, {sum}, some day after {date}."
7. "The pictures are in order" / "The {sum} for {thing} is not, as far as this phone knows."

Old pictures

1. "{size} of {thing}" / "Closed on {date}. The pictures can go and the record can stay."
2. "Still looking at {thing}?" / "{pictures} from a hire that closed on {date}. {size}."
3. "Room for the next one" / "{thing} has been closed since {date} and still takes {size}."
4. "Old dents, {size}" / "{thing}, closed {date}. Keep the pictures or let them go."
5. "{pictures} nobody asked for" / "{thing} went back to {firm} long ago. Clearing them frees {size}."
6. "A quiet {size}" / "{thing}, closed since {date}. Its page can clear the pictures and keep the dates."

Rules: 08:00 to 20:00 only; at most one a day; at least three days between two that are not "due back", longer for each
one that was not followed by opening the app; at most three about one deposit; one about old pictures per hire in 60
days; never the same line twice in a row. Three weeks after the last visit all of them stop, "due back" as well, until
the app is opened again (AGENTS.md asks for a full stop). If the usual hour has passed when a hire due tomorrow is
entered, the word comes about three hours later the same day. All are taken back and planned again whenever something changes. The lock screen
shows the thing, the firm and the sum; Settings says so.

## Review request

Completed task: a return finished with every view matched or skipped. Asked on home, at rest, through
`@foundry/review-request`: three on three days, once per version and per 120 days. Never on the camera, never while the
nudge question shows.

## Anti-patterns

A dashboard of figures. A list of rows with a small icon each. A form with eight empty boxes before the first picture. A
percentage for how well two pictures match. A red or green verdict on a pair. The words "proof", "evidence", "claim".
Rounded or cropped pictures.

## How it differs from its siblings

From the briefs and code of the other apps. Nobody has compared running builds; that is still to be done.

| Dimension     | Hireshot                                        | Crateback                           | Coreturn                           | LiftSheet                        |
| ------------- | ----------------------------------------------- | ----------------------------------- | ---------------------------------- | -------------------------------- |
| Hierarchy     | Pictures first, no figure on home               | Balance per customer                | One sum of money                   | Vehicles and counts by grade     |
| Composition   | Edge-to-edge picture strips; full-screen camera | Perforated stubs, total at the foot | Dark slab with three bins under it | Rail of systems, total at bottom |
| Typography    | Condensed bold names, small system text         | Stencil counts, capitals as heads   | Heavy leaning figures              | Capital state words              |
| Shape/density | Square frames in joined pairs, very loose       | Square rows, dense form             | Tags with an eyelet and a stub     | Panels and three-state controls  |
| Imagery       | The user's photographs, ghosts, empty frames    | Stacks of bars                      | Hazard stripes                     | None                             |
| Interaction   | Line up with a ghost, hold to flip              | Count taps out and back             | One touch moves a tag to a bin     | One tap per grade                |

## Usage statistics and privacy

`<TelemetryProvider>` wraps the root in `app/_layout.tsx`. The switch stands in Settings. One event, `feature_used`, with
constant names, never a picture, name, sum or note. Wording from `docs/TELEMETRY.md`.

## Usability targets (none measured)

Five people who hire equipment, unaided: a walk-round of eight views in under 90 seconds; a return of eight matched
views in under 2 minutes; four of five say without help what the faint picture is for; the record of a hire from three
weeks ago found in two touches.

## Performance budgets

Devices (assumed): iPhone SE (3rd generation) and Pixel 6a. Data: 60 hires with 16 pictures each. Flow: open, walk
round eight views, return them, flip through the pairs, make a PDF. The camera sets the memory limit; the yard sets the
start time. Nothing has been measured.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 350,
    "downloadMiB": 45
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 120,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 400,
    "downloadMiB": 50
  }
}
```

Other limits: a stored picture has a long edge of at most 1,600 px; shutter to next view under 900 ms at p95.

## Design review evidence

None. See `QA.md`.
