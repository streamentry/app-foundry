# Crateback design brief

Status: written before the UI, 2026-12-24. Nothing here has been seen on a device yet; every choice is an
assumption until it has.

## Audience and needs

A driver or owner standing at a customer's back door with a crate in one hand. One thumb, bright daylight or a
dim cold store, often gloves, often no signal. They read numbers, not sentences.

## Job and success

Book what went out and what came back at this door, and see the customer's new count before leaving. Success:
8 touches or fewer when up to six crates move in total, or when the drop repeats the last delivery and up to five crates come back; under 15 seconds (not measured); no
keyboard. "Same as last" fills the Out counts with the last delivery in one touch.

## Thesis: the docket at the door

The app is a carbon-copy delivery docket book. Each customer is a docket stub; each stop is a line on it.
Numbers are large and stencilled like the marking on a crate; words are small column heads. Two directions
carry all meaning: **out** (rust, arrow up-right) and **back** (pine, arrow down-left). Colour never stands
alone: each direction always has its arrow and its word.

## Information architecture

No tab bar. One stack:

1. **Round** (home): every customer as a stub, longest wait first. A strip pinned at the bottom gives the one
   total: crates out and how many customers hold them. A three-way filter sits under the title: All, Holding,
   Waiting. From twelve customers on, a search symbol opens a name field.
2. **Door slip** (tap a stub): the signature screen. One row per crate type with two tap targets side by
   side, OUT and BACK. A tap adds one; the small minus takes one off; a long press opens a number pad.
   "Lost" is a quiet third control behind a chip. Under the rows a result line shows "holds 14 → 17" as the
   numbers change. The customer's door note stands at the top. "Same as last" sets every Out to the last
   delivery. The corner of each box belongs to the minus at every count, so quick taps cannot land on both. A slip
   carries the day of its first count and is kept past midnight. One button: **Book stop**.
3. **Customer**: what they hold now, the age of the oldest crate, the reference value, then the docket lines
   newest first. A voided line stays, struck through. Actions: share statement, edit, retire. Each stop
   can be sent on its own as a plain-text slip. Notes are never part of what is shared.
4. **Yard**: per crate type, a single bar split into in the yard, out, lost. Crates that came back beyond the book
   are named under it, not set against what others hold.
5. **Settings**, in the order the app is used: the round (the waiting limit, drawn as its clock chip between two
   steps), reminders (two tiles to tick and a strip for the time of day), the book (business name, crate types,
   currency, retired customers), your data (backup, restore, CSV, usage statistics), help and small print.

The unconventional choice: the home list is not alphabetical. It is ordered by who has held crates longest,
because that is the order of the conversations the driver needs to have.

## Composition

- Stub row: name on the left; on the right one **stack tally** per crate type, a small column of bars (one
  bar per five crates, up to six bars) with the count beside it. Under the name, when past the limit, a chip
  with a clock symbol and "52 days".
- Stubs are separated by a dashed perforation line, not by cards or shadows.
- Door slip rows are dense and fixed height so the two columns line up down the screen like a printed form.

## Typography

System font only (SF on iOS, Roboto on Android). Counts: heavy weight, tabular figures, 28 to 34 pt on the
door slip and 20 pt on stubs. Column heads (OUT, BACK, LOST, HOLDS): 12 pt, semibold, upper case, letter
spacing 1. Body 16 pt. Everything scales with the system text size; rows grow in height instead of clipping.

## Colour (semantic, light and dark)

| Token  | Light   | Dark    | Use                                  |
| ------ | ------- | ------- | ------------------------------------ |
| paper  | #F4F1EA | #151412 | Background                           |
| stub   | #FBF9F4 | #1E1C19 | Row and form surface                 |
| ink    | #1C1B19 | #F0ECE3 | Text and counts                      |
| faint  | #5F5A50 | #B3AC9E | Column heads, secondary text         |
| rule   | #CFC8B8 | #3A362F | Perforations and form lines          |
| out    | #A63D17 | #F0936A | Out direction, with arrow up-right   |
| back   | #1B6349 | #74CDA6 | Back direction, with arrow down-left |
| wait   | #8A5A00 | #E8B44C | Waiting-too-long chip, with clock    |
| action | #1C1B19 | #F0ECE3 | Primary button fill (text in paper)  |

Text pairs must meet WCAG AA (4.5:1); symbols and bars 3:1. A unit test computes every pair in both themes.

## Shape and density

Corner radius 6 on controls, 0 on stubs. Touch targets at least 48 by 48; the OUT and BACK targets are at
least 64 tall and each fills almost half the row width. 16 pt side margins.

## Imagery and icons

`@foundry/icons` only. App icon: a stencilled crate seen from the front with a return arrow cut into it, rust
on paper. Empty state of Round: a large crate symbol, the line "No customers yet", the hint "Add the first
door on your round", and the action "Add customer". No illustrations elsewhere.

## Motion

A booked stop: success haptic, the result line settles, the screen returns to the customer. Stepper taps give a
selection haptic. No decorative animation. With reduced motion on, nothing moves.

## States

Empty book; first customer with no crate types (asks for one type first); over-return warning (confirm, never
block); backdated stop; voided stop; retired customer who still holds crates; restore refused (reason in plain
words, nothing changed); long names; text at the largest size; 500 customers.

## Platform differences

iOS: native stack with swipe back, system date picker, SF Symbols. Android: system back, Material date picker,
edge to edge. The share sheet is the system one on both.

## Voice

A yard foreman: dry, short, concrete, never cheerful. Buttons are one to three words, verb first.

### Reminders

Local notifications only, asked for after the first booked stop with the line "Tell me when crates have been
out too long?". Nothing is scheduled before a yes, and a question cut short is put again after a later stop.
Two kinds, each with its own tick and a shared time of day:

- **Waiting** (`overdue`): crates past the owner's limit. "Worth a word at the door. 2 customers still hold 31
  crates from 28 days back or more."
- **Quiet week** (`tally`): nothing booked for a week while crates are out. "Is the book up to date? 9 days
  without a stop, and 44 crates out. Worth a minute."

What makes it more than a reminder: it reports a number from the user's own book that they cannot know without
opening it, and it never fires when the book is square. No customer is named on the lock screen. At most one
is pending, at least three days apart, never before 08:00 or after 20:00, none at all after three quiet weeks. The
planner also stops after two ignored reminders, but that rule cannot normally trigger: only one is ever pending and
planning runs only while the app is open, so one unanswered reminder is already followed by silence. The pools are in `src/domain/nudges.ts`.
Do: numbers, the yard, the round. Don't: exclamation marks, guilt, streaks, emoji, "come back".

## Review request

After three booked stops on three different days, when the user is back on the Round list and idle.

## Budgets (not measured yet)

Cold launch to a usable Round list under 2 s on the slowest supported phone; stepper feedback under 100 ms;
Round list of 500 customers scrolls without dropped frames; download under 40 MB.

## Anti-patterns

No dashboard of cards. No tab bar. No onboarding carousel. No free-text count fields on the door slip. No
colour-only status. No money language that suggests the app charges or refunds anything.

## How it differs from its nearest siblings

Against Shelfdue and Furrowlot (the newest Foundry apps): hierarchy (balances per customer, not dated tasks);
composition (single stack with a pinned total, no tabs); typography (stencil counts under small-caps form
heads); shape and density (perforated stubs, a two-column form); imagery (stack tally bars); interaction (tap
to add at the door, long press for the pad). Not compared on a screen: none of the three has been run.
