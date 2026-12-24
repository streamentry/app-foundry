# Zoneflag design brief

2026-12-25, written before the code. No screen has been seen on a simulator or a device. Every choice is an assumption
until somebody has used it on a lawn.

## Audience and needs

A homeowner between the controller in the garage and the far corner of the lawn. One hand on the phone, wet grass, hard
sun, a head hissing somewhere, and a station that switches itself off after a few minutes. Often over fifty, often
without reading glasses. They need: large targets, a figure they can read at arm's length, no typing while water runs, and
nothing that asks for a signal at the back fence.

## Job and success

"Which station is this, and where is everything?" Success: six stations walked in under 15 minutes with radios off; a
buried valve box uncovered from its card at the first dig. Neither is measured.

## Thesis: the flag in the lawn

Irrigation people walk a yard with a bundle of wire flags and push one in wherever a head comes up. The app is that
bundle. The home screen is the yard itself, a picture from edge to edge, and everything known is stuck into it. Nothing
is a row in a list until somebody asks for the list.

**The unconventional choice.** There is no map. A photo taken from the porch replaces the plan view, although it has
perspective and no scale. People recognise their own hedge at once and an aerial tile hardly ever. What must be exact, the
buried box, is not taken from the picture at all but from two tape measurements.

## Principles that should outlast the look

1. The picture is the page. Controls lie at its edge and never cover its middle.
2. One tap, one head. Everything else about a head can wait.
3. A station is a number first. Color and shape help; they never carry it alone.
4. The app records what the owner saw. It does not advise when to water, drain or dig.

## Information architecture

No tab bar and no dashboard.

- **Yard** (home). The picture; views along the top; the station keypad along the bottom. Pressing a key leaves only that
  station's flags standing. One main button: **Walk**.
- **Walk.** The same picture with one station, full screen. Tap for each head.
- **Flag.** What stands at one spot: a head, or a buried part with its **card**.
- **Two tapes.** The measurements behind a card.
- **Roll call.** Every flag as words, station by station, then the buried parts: the way round the picture for screen
  readers, and for people who like lists.
- **Door chart.** The sheet, as it will print.
- **Log.** Repairs, newest first. **Season.** Three short lists, each with a date the owner picks.
- **Station**, **View**, **Fix**, **Settings**: short pages.

## Primary interaction: the walk test

Pick a number on the keypad, press Walk, turn that station on at the controller. Each head that comes up gets a tap, and a
flag drops there with a tick in the hand. The count grows in the corner. **Undo** takes back the last tap. Two fingers zoom
and move the picture, one finger moves it when it is zoomed. A long press picks a flag up to move it. The kind of head
(spray, rotor, drip, bubbler) is a chip that stays set for the next taps, not a question for each head.

On a **second walk** the old flags stand there hollow. A tap on one fills it: seen. At the end the app names those that
stayed hollow and asks whether to mark them as not popping up. So the second walk is an inspection, with the same thumb.

Every tap is saved at once. A walk that is cut short loses nothing.

## The card: two tapes

A buried part is found again with two distances from two fixed points that the owner names ("garage corner", "driveway
edge"). The card draws the two points and an arc round each; the part is where the arcs cross. Depth, a note for which side
of the line, and one photo complete it. If the distance between the points is known as well, the drawing is to scale and
the app says so when the three cannot meet. Otherwise it is a sketch and says that.

Feet, inches and sixteenths or meters, chosen in Settings; each length is kept exactly as it was typed.

## Composition

The picture fills the screen under the status bar on a dark ground in both themes, like a slide. Top edge: view names as
plain tabs. Bottom edge: a panel with one rounded top edge that holds the keypad, keys in a single row that scrolls, and
under it the name of the pressed station with Walk at the trailing end. In landscape the panel moves to the trailing side.
Other pages are plain sheets: one large object at the top (the flag, the arcs, the chart), then short groups.

## Typography

Station numbers are the voice of the app: rounded, heavy, tabular (`ui-rounded` on iOS, `sans-serif-black` on Android),
like the digits on a controller. 34 on the walk, 22 on a key, 13 inside a flag. Names 20 bold, text 16, small print 13 in
the system sans. No capitals set for style. No font file ships. All text follows the system size; above 1.35 times, pairs
stack. Digits inside a flag do not grow, because the flag would hide the picture; the same number is in the roll call.

## Color (semantic, light and dark)

| Token   | Light   | Dark    | Use                                               |
| ------- | ------- | ------- | ------------------------------------------------- |
| ground  | #EDF0EA | #0E1310 | Behind sheets                                     |
| panel   | #FFFFFF | #1A211C | The keypad panel, groups, fields                  |
| ink     | #18211B | #EDF2EC | Text                                              |
| soft    | #4C5850 | #A8B5AB | Second line, small print                          |
| line    | #CBD3CB | #303A33 | Quiet lines                                       |
| rim     | #6E7B71 | #7E8C82 | Edges of keys, fields and chips                   |
| press   | #1B5E40 | #8AD6AC | The one main button, the chosen key               |
| onpress | #FFFFFF | #0E1310 | Text on it                                        |
| alarm   | #A2280F | #FF9F88 | Open problems and delete: with a symbol and words |
| fine    | #1F6B46 | #8AD6AC | Fixed, walked: with a check and the word          |

The picture lies on #101411 in both themes.

**Station colors** are those of real marking flags: blue, orange, yellow, pink, white, red, green, purple. Each has its
own text color at 4.5:1 or more, and every flag has a dark and a light rim so that it stands out on grass, on concrete and
at dusk. Color repeats after eight stations and shape after five (disc, square, diamond, arch, drop), so no two of the
first forty stations look the same, and the number is always there. `tests/look.test.mjs` checks all pairs and this table.

## Shape and density

A flag is 28 pt on a 12 pt mast; its foot, not its middle, marks the spot, so that the head stays visible. Buried parts lie
flat: a square plate with a symbol and no mast. Keys are 56 pt, everything that can be pressed at least 48. Sheets have
14 pt corners, keys 12. Loose density on the walk, medium elsewhere.

## Icons and imagery

`@foundry/icons` only, semibold at 18 to 22 in controls, light at 56 in empty states. New names: `flag`, `walk`,
`sprinkler`, `valve`, `sketch`, `target`. Icon-only: add, undo, share, settings, close, more. The imagery is the owner's
yard. A yard without a photo gets a sketch grid, drawn by the app. The app icon is our own drawing: one orange flag with a
3 on it, standing in a mown stripe (`scripts/draw-flag.mjs`). Nothing is copied or bought.

## Motion and feel

A dropped flag lands from 14 pt above in 160 ms and stays. Pinch and pan follow the fingers on the UI thread. Isolating a
station fades the others in 140 ms. With reduced motion flags appear in place and nothing fades. Haptics: one tick for each
flag, one success when a walk or a repair is finished, none for errors.

## Important states

No view yet; a view without flags; no station; a station never walked; a walk with no taps; a second walk with hollow flags;
camera refused; a picture that cannot be read or stored; a picture file that has gone missing; a card with one tape only;
three lengths that cannot meet; storage full; saved data that cannot be read; a refused backup; notifications refused;
sharing not available.

## Platform differences

iOS: native stack with swipe back, SF Symbols, the system's photo picker, camera, share sheet and date picker. Android:
system back, Material Symbols, the Android photo picker, date dialog, edge to edge. Confirmations are the system's own.

## Large text, right to left, screen readers

The picture never mirrors: left in the photo is left in the yard. Everything around it follows the reading direction. Every
flag is a button that reads "Station 3, rotor, front yard, leaking". Because a picture with forty flags is tiring to hear,
**Roll call** offers the same flags as a list with the same actions, and is the first control a screen reader meets on the
yard. During a walk, a button "Add flag" drops one in the middle of the picture for people who cannot tap a spot; it can be
nudged from its page with four arrows.

## Voice

The neighbour who did this for a living and still has flags in the truck. Dry, exact, a little slow. Do: say the station,
the head, the day. Do not: cheer, scold, hurry, or promise a green lawn. No exclamation marks, no emoji. Never say what the
weather will do.

### Nudges

Local notifications only. Offered after the first finished walk test, on its last page: **Nudge me** or **No thanks**.
Nothing is asked at the start. Settings has a switch for each kind and one time of day.

- **Open problem** (`trouble`): a flag marked as leaking, blocked, tilted or not popping up, still open after three days.
- **Your date** (`season`): the day the owner wrote down for start-up, the mid-season check or winterizing.
- **Never walked** (`unwalked`): a station that has a key but was never walked.
- **Bare view** (`bare`): a picture without a single flag.

What makes them more than reminders: they carry a finding from the owner's own yard that is easy to forget because it is
out of sight, under the lawn or behind the garage, and they stop as soon as it is dealt with.

The pools, written by hand, in `src/nudge/lines.ts`:

Open problem

1. "{Head} is still {trouble}" / "Marked {ago}, {view}. The flag is where you left it."
2. "Station {no} has a loose end" / "One head {trouble}, {view}. Ten minutes and a trowel, usually."
3. "About that head by the {view}" / "Station {no}, {trouble}, {ago}. It has not fixed itself."
4. "{ago}: {trouble}" / "Station {no}, {view}. Fix it or take the mark off."
5. "Bring the flat screwdriver" / "Station {no} still has a head {trouble}, {view}."
6. "The lawn remembers" / "So does the map: station {no}, {trouble}, {view}."
7. "Before the next mowing" / "{Head}, {view}, is down as {trouble}."

Your date

1. "Today is the day you wrote down" / "{Task}. The list is short."
2. "{Task}, says your own handwriting" / "You picked this date. The list is where you left it."
3. "Controller door open?" / "{Task} is on for today, by your own calendar."
4. "{Task} today" / "{left} to tick off, in the order you walk them."
5. "You asked for this one" / "{Task}, on the date you chose."
6. "Boots first, then the list" / "{Task} is down for today. {left} on it."

Never walked

1. "Station {no} is a rumor" / "It has a key on the map and no flags. One run of water settles it."
2. "What does station {no} water?" / "Nobody has walked it yet. Turn it on and look."
3. "One number without a place" / "Station {no}. A walk takes about as long as the station runs."
4. "{count} still dark" / "Station {no} would be next, if you are out there anyway."
5. "Somebody wired station {no}" / "The map does not know to what. Turn it on once and find out."
6. "Station {no}, sight unseen" / "Next time it runs, take the phone along."

Bare view

1. "{View}, no flags" / "Nice picture. Nothing sprinkles in it yet."
2. "Nothing stands in {view}" / "Is it really dry back there, or just not walked?"
3. "{View} is still only a photo" / "Pick a station that waters it and walk."
4. "A picture without a flag" / "{View}. Even the shut-off would be a start."
5. "Heads hide well in {view}" / "Not one is marked so far. Water brings them up."
6. "{View}, taken {ago}" / "The picture is there. The flags are not."

Rules: between 8:00 and 20:00 at the hour chosen in Settings; at most one a day; at least three days between two that are not
the owner's own date; each one that is not followed by opening the app within a day doubles that gap (3, 6, 12 days); after
four in a row without an answer they stop until a nudge setting is touched. Whatever was planned ends 21 days after the last
visit. **One exception, on purpose:** a season date is an appointment the owner made, sometimes half a year ahead, so it
is kept past the 21 days, once, on its day. Never the same line twice in a row for one kind. Everything planned is taken back and
worked out again at each change and each opening.

Read aloud by an independent person: not done.

## Review request

Finished task: a walk test with at least one flag or a closed repair. Asked on the yard, at rest, through
`@foundry/review-request`: three tasks on three days, once per version and per 120 days. Never on a walk, never while the
nudge question is up.

## Anti-patterns

A home page of cards. A form for each head. A dashboard that counts problems. Pins that hide the head they mark. A map that
needs a signal. Green gradients and water drops. A score for the lawn. Advice on dates, wiring or backflow rules.

## How it differs from its siblings

From briefs and code; running builds have not been compared.

| Dimension         | Zoneflag                                 | Hireshot                    | Acrefolio                  | Crateback                | Skeinlot                |
| ----------------- | ---------------------------------------- | --------------------------- | -------------------------- | ------------------------ | ----------------------- |
| Hierarchy         | A place first, facts stuck into it       | Pairs of pictures by hire   | Next due date by system    | Balance by customer      | Answer in a sentence    |
| Composition       | One picture edge to edge, keypad below   | Strips and pairs, scrolling | Dated service cards        | Stubs, total at the foot | Shelf of drawn skeins   |
| Typography        | Rounded heavy digits, little else        | Condensed names             | Serif titles, mono figures | Stencil counts           | Quiet sentences         |
| Shape and density | Flags on masts, flat plates, big keys    | Square frames               | Cards with a status rail   | Square dense rows        | Bands and stitches      |
| Imagery           | One lasting photo or a sketch grid; arcs | Two photos, a ghost         | None                       | Bars                     | Skeins in chosen shades |
| Interaction       | Tap a spot, pinch, pan, carry a flag     | Line up a camera, flip      | Log a service in a form    | Count taps out and back  | Touch the nth skein     |

## Usage statistics and privacy

`<TelemetryProvider>` wraps the root in `app/_layout.tsx`. The switch "Share anonymous usage statistics" stands in Settings
under "Your data", on by default. One event, `feature_used`, with a constant `feature`: `walk_done`, `repair_logged`,
`card_saved`, `chart_pdf`, `chart_text`, `view_pdf`, `csv`, `backup`, `restore`. Never a name, note, picture, length, cost or
count. Text from `docs/TELEMETRY.md`. Pictures are re-encoded when they come in, which leaves out the place where they were
taken.

## Usability targets (none measured)

Five homeowners, unaided: first head flagged within 90 seconds of the first start; six stations in under 15 minutes; four of
five find a hidden lid with the card within 3 minutes; four of five say without help what a hollow flag means; the door chart
printed or sent in three touches from the yard.

## Performance budgets

Devices (assumed): iPhone SE (3rd generation) and Pixel 6a, both at 60 Hz. Normal data: 3 views, 8 stations, 45 flags.
Demanding: 8 views with 2,048 px pictures, 24 stations, 300 flags with 150 in one view, 400 repairs. Flow: cold start, isolate a station,
pinch and pan for 10 seconds, walk with 15 taps, carry one flag, open a card, make both PDFs. The gestures set the frame
limit, one decoded picture of 2,048 px (about 16 MiB) sets the memory. Nothing is measured.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 80,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 300,
    "downloadMiB": 45
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 380,
    "downloadMiB": 50
  }
}
```

Other limits: a stored picture has a long edge of at most 2,048 px, a card photo 1,280 px; a backup is at most 80 MB.

## Design review evidence

None. See `QA.md`.
