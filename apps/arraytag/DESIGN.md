# Arraytag design brief

Written 2026-12-25, before the screens. Nobody has seen a screen on a simulator or a device. Every choice is an
assumption until somebody has.

## Audience and needs

One person kneeling on a roof or standing at a pallet: sun on the glass, gloves, one hand on a rail, a label the size of a
matchbox. They think in places ("second row, third from the ridge"), not in lists. Needs: targets that forgive, a place that
is always named, and proof that the last label really landed.

## Job and success

Map a roof face while laying it. Success: after each label the installer sees which place it went to and which is next,
without touching the screen between two scans. A service technician finds the place of a serial from its last digits.

## Thesis: glass going onto the roof

The board is the roof. An empty place is an outline on drafting film. A mapped place is a pane of dark glass with the tail of
its serial etched in it. The roof darkens as the work goes on, so progress is seen, not read. The next place wears a chalk
frame, like the marks installers snap onto a roof.

**Signature interaction: the fill run.** Pick the first place and a way of walking (rows, back and forth, columns). Each
serial lands and the chalk frame walks on, around skylights and chimneys.

**The unconventional choice:** the camera is a letterbox strip under the roof, not a full-screen scanner. The roof stays in
sight, because the question on a roof is not "did it beep" but "where did it go".

## Information architecture

One stack, no tab bar.

1. **Roofs** (home): each job as a small drawing of its faces, with how many places are mapped and how many things to check.
2. **Board**: one face at a time, switched by name. A tray at the thumb has three tools: **Fill**, **Strings**, **Shape**.
   With no tool in hand, a tap opens the module.
3. **Module**: full serial, place, string and position, note, swap history. **Swap** replaces it and keeps the old one.
4. **Checks**: what does not add up, each line leading to its place on the board.
5. **Hand over**: PDF, CSV or text. It says first what is still open.
6. **Find**: the last digits of a serial, over all jobs, replaced modules included.
7. **Settings**.

## Composition

The board takes the space, the tray is fixed below it. In landscape the tray stands beside the board. Home rows are drawings
first, words second. No cards with shadows: film ground, sheet surfaces, hairlines.

## Typography

Two voices. Names and actions: the system face, heavy, sizes 28, 20, 16, 13. Anything that identifies a thing (serial, place,
count): the system's fixed-width face, so that 8 and B, 0 and O are easier to tell apart and digits line up. The serial on
the module page is 26, broken into groups of four for reading aloud. All text follows the system size. Inside a pane it grows
up to 1.4 times and the panes grow with it; the full text is on the module page.

## Colour (semantic, light and dark)

| Token   | Light   | Dark    | Use                                              |
| ------- | ------- | ------- | ------------------------------------------------ |
| film    | #E9EFF1 | #0B1418 | Ground                                           |
| sheet   | #F8FBFC | #152127 | Tray, rows, fields                               |
| ink     | #10262F | #E6F0F3 | Text                                             |
| soft    | #4B626C | #9FB4BD | Small print, outlines of empty places            |
| line    | #B9C8CE | #34464E | Hairlines only, never the sole edge of a control |
| press   | #D9E3E7 | #22323A | Pressed and chosen ground                        |
| glass   | #12303D | #2F6C84 | A mapped module                                  |
| etched  | #EAF6FA | #F2FBFE | Serial on glass                                  |
| chalk   | #B4450B | #FF9A5C | Next place, main button                          |
| onchalk | #FFFFFF | #2A0F00 | Text on chalk                                    |
| warn    | #8A5200 | #F0B45A | To check, with a triangle and a word             |
| good    | #1D6247 | #7FCFA9 | Nothing to check, with a tick and a word         |

Strings have a tone, a shape and a letter: six tones, seven shapes, so 26 strings never share a pair. A string is never
shown by tone alone. `tests/look.test.mjs` holds text to 4.5:1 and shapes to 3:1 in both themes and compares this table with
the code.

## Shape and density

Panes have a 3 pt corner, buttons 10 pt, nothing is a pill. A pane is at least 48 by 48 at the smallest zoom, taller when the
modules stand upright. The gap between panes is 3 pt, like the gap between real clamps. Buttons 52 pt high.

## Icons and imagery

`@foundry/icons`, regular weight, ink. The mark for a module is the drawn pane. App icon: six panes on a roof slope, one in
chalk outline, waiting. Drawn by `scripts/draw-icon.mjs`. Empty home: the same drawing in outline.

## Motion and feel

The chalk frame moves to the next place at once. Panning uses the platform's own scroll view. A pinch scales the board on the
UI thread and settles on a pane size. A success haptic when a serial lands, a warning haptic when one is held back. Reduced
motion removes the settling and page slides. Nothing decorative moves.

## Important states

No jobs; a new face, all empty; a run with no place left; a run that ended with places left elsewhere; serial already on this
roof; serial unlike its neighbours; web link or product barcode scanned; camera not asked, refused, absent; camera refused for
good (way to the system settings); a place with a serial that is to be switched off; a string over or under its count; nothing
to check; hand-over with open points; a job that cannot be read (the others stay usable, it is never written over); storage
refused; restore refused; more text size than a pane can hold.

## Platform, right-to-left, screen readers

iOS: swipe back, SF Symbols, system date picker. Android: system back, which first puts the tool down; Material Symbols, edge
to edge. Words follow the reading direction. The board does not: the left of a roof stays on the left. Each pane is one
element: "Row 2, column 3, string A position 5, serial ending 4821" or "Row 2, column 3, empty". Panning is a real scroll
view, so screen readers can reach panes outside the picture. Pinching always has buttons beside it.

## Voice

A lead installer talking to somebody who can do the job: places, numbers, no praise.
Do: say where. Say what to do next. Don't: exclamation marks, "oops", guarantees, words like warranty-proof or compliant.

### Nudges

Local only. The question is put after the first finished task (a face with every place mapped, or a first hand-over), never at
launch: "Remind you when a roof is left half mapped?" Three kinds, each with a switch, one time of day:

- **Half mapped** (`gaps`): a job was started and left for two days with empty places or open checks. "Glass without a name. One
  roof has 3 places without a serial. You left it 5 days ago."
- **Not handed over** (`unsent`): everything is mapped, nothing to check, and no copy has left the phone for three days. "Done is not
  delivered. 24 modules mapped and checked. The PDF is under Hand over."
- **One phone** (`copy`): 40 or more serials recorded since the last backup. "If this phone goes off a roof. 212 serials go with
  it. They are in no backup."

What makes them more than reminders: each is a count from the user's own roofs, and each names a consequence only somebody on a
roof would think of. No job name appears, because it is often an address.
Rules: 08:00 to 19:00; one a day at most; steps of 3, 7 and 14 days, so each unanswered one makes the next rarer; nothing more
than 28 days after the last visit; the same thing at most once in 30 days; never the same line twice in a row; all cancelled
and planned again when something changes. The whole series is planned at once, because nothing changes while the app is shut.
At least six lines per kind, handwritten, in `src/model/nudgeLines.ts`.

## Review request

Completion event: a hand-over (PDF or CSV) of a job in which every place is mapped and nothing is left to check. Sample jobs do
not count. Asked on the home screen when idle, after three such hand-overs on three different days, at most once per version and
per 120 days (`@foundry/review-request`).

## Performance budgets (none measured)

| What                                                | Budget           |
| --------------------------------------------------- | ---------------- |
| Cold launch to usable home, 200 jobs, slowest phone | under 1.8 s      |
| Barcode seen to pane filled                         | under 150 ms     |
| Tap to visible answer                               | under 100 ms     |
| Pan and pinch, 10 by 12 face                        | no dropped frame |
| Peak memory with the camera open                    | under 260 MB     |
| Download                                            | under 40 MB      |
| Checks for a job of 600 modules, in Node            | under 60 ms      |

## Anti-patterns

A list of serials as the main view. A full-screen scanner. A form with "Row" and "Column" fields. Green and red as the only
sign. A dashboard. A tab bar. Pictures of happy people on roofs.

## How it differs from its siblings

From briefs and code; no running builds were compared.

| Dimension     | Arraytag                                    | Crateback                       | Skeinlot                               |
| ------------- | ------------------------------------------- | ------------------------------- | -------------------------------------- |
| Hierarchy     | A place on a drawn roof, then its serial    | Customer balance, longest wait  | A sentence that answers, then the yarn |
| Composition   | Two-way board with a tool tray at the thumb | List of perforated stubs        | Full-width bands under a masthead      |
| Typography    | Fixed-width identifiers, heavy system names | Heavy figures, small-caps heads | Book serif and rounded print           |
| Shape/density | Dense grid of panes, 3 pt gaps              | Dense two-column form           | Airy bands, round skeins               |
| Imagery       | The roof itself, darkening as it fills      | Stacks of bars                  | Skeins in their own shade              |
| Interaction   | A cursor that walks; tools; pan and pinch   | Tap to add one, number pad      | Touch the skeins to pick an amount     |
