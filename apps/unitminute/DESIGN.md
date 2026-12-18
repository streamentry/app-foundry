# UnitMinute — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Physical, occupational and speech therapists in small or solo practices who time
treatment between patients and then argue with denials. They glance at the phone mid-session, one hand on a client.
Readable from a metre away, one-tap segment switching, no colour-only states. Minimal identifiers by design: a client
code (for example "JD-04"), never a name, date of birth or diagnosis.

**One job the first screen must accomplish:** Start or resume today's session timer and show the timed minutes and
units it adds up to so far.

**Current alternative, point of improvement, and competitor screenshots:** A wall clock, a sticky note and a
cheat-sheet chart; or a full EMR. UnitMinute times each service segment, applies the published Medicare 8-minute-rule
arithmetic and shows the working, then tracks denied claims and appeal dates the user sets. Competitor captures: TODO
(human).

**Design thesis and enduring principles:** _The timer dial._ The first screen is one large circular dial: the ring
fills in 15-minute laps, a tick marks the 8-minute threshold of the current lap, and the centre shows total timed
minutes over units. Segments are coloured wedges with labels in a legend below. What should endure: whole minutes,
the rule shown with its source name, the user's own codes, and no payer claims.

**Distinct content hierarchy / primary action flow:**

1. Today (dial): client code picker, the dial, and a segment rail of the user's service labels (chips). Tap a chip to
   start timing it; tapping another switches; Pause and Finish are icon buttons with labels. Primary action: Start.
2. Timing: each segment stores start and stop timestamps; minutes = floor(elapsed seconds / 60) per segment, editable
   before finishing. The running start time is persisted, so the timer survives restart. No background tracking.
3. Units (CMS 8-minute rule, labelled "Medicare 8-minute rule arithmetic — CMS Medicare Claims Processing Manual,
   Pub. 100-04, Ch. 5, §20.2. Your payer may differ."): T = Σ minutes of segments marked **timed**.
   Total units = floor((T + 7) / 15), so T < 8 → 0, 8–22 → 1, 23–37 → 2, and so on. Allocation: each timed code gets
   floor(mᵢ / 15) units; leftover units = total − Σ floors go one each to codes in descending order of remainder
   mᵢ mod 15; equal remainders are flagged "Tie — you choose" and the user picks. **Untimed** (service-based) labels
   count 1 each and are listed separately. The screen shows each step as a line of arithmetic.
4. Session states: RUNNING → PAUSED ↔ RUNNING → FINISHED (minutes confirmed) → LOGGED. A logged session is read-only;
   corrections create an amended copy with a reason, keeping the original.
5. Claims: date of service, client code, payer label (free text), amount (cents), submitted date, status. The Claims
   screen carries search over client code, payer, dates, denial/write-off notes, amount text and status word, plus
   status chips All, Submitted, Paid, Denied, Appealed, Upheld, Written off, a live Showing X of Y claims count,
   Clear and a No matching claims state, so the 1,500-claim budget stays findable. Machine:
   SUBMITTED → PAID or DENIED; DENIED → APPEALED → PAID or UPHELD; DENIED or UPHELD → WRITTEN_OFF (reason required).
   Denial reason is free text. Appeal-by date is **user-entered** ("you set this"); days left = date − today in local
   days. Outstanding = Σ amounts of DENIED and APPEALED claims.
6. Share: PDF day sheet (sessions, minutes, unit working) and CSV of sessions and claims.
7. Settings: service labels (code text, timed or untimed; empty by default, no shipped code list), currency code, CSV
   export, JSON backup and restore (whole file validated, malformed or oversized rejected), delete all data
   (confirmed twice), privacy and support links, scope note: "Arithmetic and records only. Not billing advice."

**Typography / type scales / number treatment:** Dial centre minutes 56pt rounded-sans semibold with tabular figures,
units 22pt beneath ("2 units"). Segment chips 15pt. Working lines in 15pt monospaced digits so columns align.

**Semantic light + dark palettes:** Cool rose-grey and raspberry (workers verify every pair at ≥ 4.5:1 and adjust
minimally).

- Light: canvas `#F4F1F3`, panel `#FFFFFF`, well `#E9E2E6`, ink `#1A1418`, muted `#574B53`, rule `#DACFD5`,
  accent `#A3245A`, onAccent `#FFFFFF`, counted `#1E6B3A`, belowThreshold `#8A5A00`, denied `#AE2328`,
  closed `#5E6670`.
- Dark: canvas `#130F12`, panel `#1C171A`, well `#282026`, ink `#F4EEF1`, muted `#BBAEB5`, rule `#3A2F36`,
  accent `#FF9EC4`, onAccent `#3A0A20`, counted `#7FD19A`, belowThreshold `#F0C070`, denied `#FF9C9C`,
  closed `#A8B0B8`.

**Shape / spacing / density:** The dial is 260pt (scales down to fit). Ring stroke 18pt with round caps; segment wedges
use six muted tints from the palette each paired with a legend label. Chips are fully rounded pills, 48pt tall.

**Art direction, image roles, and sources:** No photography. Icons: `timer`, `play`, `pause`, `stop`, `clock`,
`document`, `warning`, `overdue`, `done`, `history`. App icon concept: a ring split into a long arc and a short arc
with one tick at the eight-minute position (no numerals or letters).

**Motion and reduced-motion equivalent:** The ring advances once per second on the UI thread (Reanimated); crossing
the 8-minute tick pulses the tick once and fires a selection haptic. Reduced motion: the ring updates per minute, no
pulse.

**First run, empty, loading, success, offline, error and recovery states:** First run: add up to three service labels
(timed or untimed) and the 8-minute-rule explainer, once. Empty claims: document symbol, "No claims tracked", Add
claim. No network states. A timer left running over 12 hours asks to confirm or edit minutes. Unreadable database
offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date picker, `Alert` for write-off and
delete. iOS keeps the screen awake only while timing (user toggle). Android uses Material Symbols via
`@foundry/icons`. No Live Activity or widget in this version.

**Localization / RTL / dynamic-type checks:** Minutes and units via `Intl.NumberFormat`; the dial fills clockwise in
all locales (clock convention), while the chip rail and legend mirror in RTL. At the largest sizes the dial shrinks
and the centre figures move below it.

**Usability targets:** Starting a segment takes one tap from launch. A therapist reads the unit total and its working
for a 3-code session in under 10 seconds. Unit results match a hand calculation for every test case. With 1,500
claims, a denied claim is found by client, payer, date, note, amount or status filter in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No payer rules, claim scrubbing, "clean claim" or
"CMS approved" claims; the rule is arithmetic with its source. (2) No AI scribe, notes or denial-letter generation.
(3) No client names, DOB, diagnoses or HIPAA claims.

**Differences from closest apps (four of six dimensions):** vs CabQuote's visit timer: _hierarchy_ (dial and units are
the screen vs a side feature writing a labor line), _composition_ (circular dial and segment rail vs list and total
bar), _typography_ (oversized rounded centre figure vs tabular totals), _motion_ (live ring with threshold tick). vs
Hours Left: unit arithmetic per session, not a retainer balance.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: claims search and
status filters added with pure `filterClaims` tests; simulator captures recorded in QA.md. 2026-12-19: next-unit
caption, day summary, spoken timer changes and appeal-deadline rows (see "Changes 2026-12-19"). Human review and
five-user timing remain pending.

## Implementation notes (2026-12-05)

Built as an engineering candidate. Differences from the brief above, each with its reason:

- **Palette:** every listed pair passed 4.5:1 unchanged. The brief names six wedge tints without values, so they are
  light `#B03A6B #2A7F87 #A06E0A #6A52B3 #3E8A4F #5B7390` and dark `#F07AA8 #5CC3CB #E3B04B #A998F0 #79C58A #8FB0D4`,
  each at least 3:1 against panel and well, and paired with a legend label.
- **Ring:** drawn from 60 Views (one bar is 15 seconds) rotated about the dial centre, so it fills clockwise in RTL.
  The app has no Reanimated, so the ring redraws from state each second and the threshold tick pulses with the built-in
  `Animated` (native driver). Reduced motion: per-minute redraw, no pulse.
- **Pause icon:** the icon registry has no pause symbol, so two bars are drawn once in `PauseButton`.
- **Keep screen awake:** not built; `expo-keep-awake` is not a dependency of this app.
- **Untimed labels:** count once per session, however often they are tapped. A timed code used in several segments is
  added before the rule is applied. An empty session is created paused; the first tap starts it.
- **Session numbers:** sessions carry a never-reused number (S-0001) from a counter that only goes up.

## Changes 2026-12-19 (app-improve cycle, not user-validated)

- **Next unit:** under the "Now timing" caption, a muted row with the `timer` symbol reads "4 min to unit 3"
  (`minutesToNextUnit` = 15 × units + 8 − T). It shows only while a session exists and runs or has timed minutes, and
  the dial's spoken label includes it. Plain arithmetic: no "earn" or "bill" wording.
- **Day summary:** when no session is active and today has sessions, a panel above Earlier today shows sessions, timed
  minutes and units (`daySummary`). Units of a session still waiting on a tie choice are left out and counted in a
  `warning` line, so the total never guesses a tie.
- **Spoken changes:** with VoiceOver or TalkBack on, starting or switching a service, pausing and finishing are
  announced, and so is each new timed unit while running (not untimed taps, not session switches). Builders in
  `src/domain/announce.ts`.
- **Appeal deadlines:** under Outstanding on Claims, "N appeal dates passed" (`overdue`, denied colour) and "N appeals
  due within 7 days" (`clock`, belowThreshold colour), counted from open claims with a date the user set
  (`appealDeadlines`). Symbol plus words; nothing shows when no open claim has a date in range.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 150 client codes, 6,000 sessions
with 15,000 segments and 1,500 claims. Flow: open the app, start a session, switch across three segments, finish and
read the units, make the day PDF.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 230,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 150,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 280,
    "downloadMiB": 45
  }
}
```
