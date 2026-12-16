# CertOak — product-specific design brief

Status: written 2026-12-13 by the app-improve cycle (run 20261213-0844) from the source on this branch. Not
device-tested (see `README.md` release status). Every audience, usability and performance statement below is an
**assumption** until target users are observed and builds are measured. Human design review: pending.

**Audience / accessibility needs:** IT professionals who hold vendor or professional-body certifications with a
continuing-education (CPE/CE) cycle, and who renew every one to three years. They often log credits in a rush,
keep evidence in email or a certificate portal, and forget how many credits are still due. They read at arm's
length, may use large system text, and some use VoiceOver or TalkBack. They need dates spoken as dates, status
in words, 44pt / 48dp targets, and text contrast of 4.5:1 or better in both themes (palette contrast is unit
tested in `tests/palette.test.mjs`).

**One job the first screen must accomplish:** Show, per certification, how many credits are logged against the
target, how many days remain in the cycle and what pace is needed to finish on time. One primary action logs
credits.

**Success condition:** The owner can tell in one glance whether a certification is on pace, and can log an
entry with its evidence reference without leaving the cycle screen. Usability target (assumption, not validated):
a new owner adds a certification with a cycle and logs one 1.25-credit entry in under two minutes.

**Current alternative and point of improvement:** A spreadsheet, a folder of certificates, or the issuer portal,
which shows what was submitted but not what is still needed this cycle. CertOak works out the straight-line pace
from the owner's own cycle dates and target, and only counts entries dated inside the cycle.

**Design thesis and enduring principles:** *A precision instrument panel with an evidence ledger.* The cycle dial
is the instrument; the ledger underneath is the record. What should endure: the owner's own numbers and dates
(CertOak never sets a target or a requirement), status that is always a word plus a symbol, quarter-credit
arithmetic that is exact, and records that are never rewritten or moved between cycles. Colours, typefaces and
platform materials may evolve.

**Information architecture and primary interaction:**
1. Home ("Renewal cycles"): header with today's date, a three-figure counter strip (tracked / behind or short /
   ends within 90 days), then one panel per certification. Footer: Add certification (hidden while empty).
2. Certification detail: header (issuer and credential ID in a reference line, name, notes), an optional cycle
   chip row when there is more than one cycle, an archived-cycle banner when relevant, the cycle instrument panel
   (dial, Logged / Required / Remaining, Days left / Pace / Submitted, one status sentence), Next cycle, the
   annual-minimum rows, then the evidence ledger. Footer: Log credits (or Current cycle when viewing an archive).
3. Entry form: credits as a quarter-credit field with help text, date (no future dates), activity, provider,
   category chips, evidence reference, note, and status (Logged or Submitted to issuer). Free text only for the
   descriptive fields.
4. Cycle form: "Start next cycle" states what is archived; the old cycle and its entries are kept.
5. Settings: plan, reminders (Pro), CSV evidence export (Pro), backup and restore (Pro), delete all, privacy.
6. Pro: perks and the two store subscriptions (top-5 cohort; keeps its existing billing).

**Composition:** One content column. The dial panel is the visual anchor on the detail screen; the counter strip
is the anchor on home. The ledger is a ruled table beneath the panel, not a list of cards.

**Typography:** Avenir Next Condensed (Android: sans-serif-condensed) for headings, caps labels and the ledger
header. Avenir Next (Android: sans-serif) for body text. Avenir Next medium (Android: sans-serif-medium) for
readouts. Every number uses tabular numerals (`fontVariant: tabular-nums`) so columns and readouts line up.
Titles and body scale with Dynamic Type; the dial centre value shrinks to fit (`adjustsFontSizeToFit`) and no
readout is clipped at the largest sizes.

**Semantic light / dark colours** (`src/ui/palette.ts`; names are the tokens used in code):
- Light: canvas `#E9EDF0`, panel `#FBFCFD`, well `#DEE4E9`, ink `#0E1821`, muted `#46525E`, rule `#BFC9D2`,
  track `#C9D2DA`, signal `#0B5C8A`, onSignal `#FFFFFF`, complete `#1C6B3C`, behind `#8C4500`, ended `#AE2328`.
- Dark: canvas `#0A1016`, panel `#121B23`, well `#0D151C`, ink `#E8EEF2`, muted `#A2B2BF`, rule `#28363F`,
  track `#25323C`, signal `#5CC8FF`, onSignal `#04121C`, complete `#72DB9C`, behind `#FFB547`, ended `#FF8C84`.
Signal blue is the single accent for progress and the primary action. Green, amber and red are used only for
pace states (target met, behind pace, ended short), always with the status word. Track and rule are decorative
and carry no text.

**Shape and density:** Four-point corners on panels, counters and chips; 1pt rules; recessed readout wells for
figures. Density is medium-high on the ledger (one row per entry, at most three lines of text) and medium on home.
No status rail on cards; status is carried by the tag and the dial.

**Icons:** `@foundry/icons` only (SF Symbols / Material Symbols), set like instrument keys: soft-cornered,
recessed well-filled `IconButton`s in signal colour at semibold weight for Settings, and a recessed square tile
with `certificate` in the header. Anchors: `certificate` (home header, panels, certification header), `calendar`
(cycles and dates), `gauge` (annual minimum), `document` (evidence ledger), `attach` and `warning` (evidence noted
or missing on each ledger row), `money` (fee dates). Status tags place a symbol (`ok`, `done`, `soon`, `overdue`,
`info`) between the indicator bar and the status word. Counters each carry a small symbol above the figure.

**Signature visual element:** The cycle dial, built from Views only. Sixty graduations sit around the circle;
ticks fill clockwise with logged credits (major ticks every fifth graduation). A long ink needle marks the share
of the cycle elapsed, so ahead or behind is visible at a glance. The same information is also read out as one
sentence, so the dial is never the only carrier of meaning. The centre shows the percentage of target logged, or
the credit total when no target is set.

**Imagery and illustration:** No photographs, stock art or illustration. Empty states use a symbol in a tinted
disc on the leading edge, one line of text and the action. Issuer names are entered by the owner and never shown
as logos or trademarks. The app icon is an original in-repo asset; sample screenshot data stays generic.

**Motion and reduced motion (as built):** The code has no `Animated`, Reanimated, `PanResponder` or decorative
animation. Pressed state changes the background colour only (no scale). Transitions are the native stack and
modal presentations. Spinners are `ActivityIndicator`s with labels. The dial is static and re-renders with its
data. Haptics: selection feedback when a choice changes, success feedback on a saved entry, cycle or purchase.
The code does not read the OS reduced-motion setting, because the app has no motion of its own to reduce; any
future animation must check it first.

**States:**
- Empty home: "Add one certification to start the dial." with Add certification.
- Empty ledger: a designed empty state with the Log credits action (no text-only empty state).
- Loading: a labelled spinner ("Loading records").
- Database error: a banner that names the reason ("Records could not be opened: ...").
- Archived cycle: banner "Archived cycle, closed <date>. Entries are kept." and the footer becomes Current cycle;
  entries are read-only in context but remain viewable.
- Outside-cycle entry: struck-through credits, the warning symbol and "Outside cycle dates — not counted". It is
  excluded from every readout and from the dial.
- Future date: refused on the entry form; nothing is saved.
- Pro lapsed: records stay readable and editable; adding a second certification opens the Pro screen.
- Pro without store products: a notice on the Pro screen, never a broken purchase button.
- Missing certification (deleted or stale route): "This certification is no longer in your records." with Back.

**Accessibility:** Each certification panel is one button whose label gives the name, status in words and the
key figures. The dial is one `progressbar` element whose label is the full status sentence. Readouts read as
"label: value unit". Ledger rows read the date, activity, provider, credits, status, evidence state and whether
the entry is counted. Cycle-year rows read their range, logged total and whether the minimum is met. Dates in
these labels are read in words ("4 December 2029"); visible text keeps ISO dates for the tabular columns.

**Platform differences:** Native stack with swipe-back on iOS; Android hardware back. Native date picker through
`DateField`. Share sheet for CSV and backup. 44pt targets on iOS and 48dp on Android (`MIN_TARGET` in
`src/ui/theme.ts`). Font family switches between Avenir Next and the Android system sans.

**Localization / RTL:** English only today. Layout uses row direction without fixed left and right offsets.
Currency is the owner's own (integer minor units, exact to the cent).

**Usability targets:** Assumption, not validated: first certification and first logged entry in under two
minutes; the pace sentence is understood by a first-time owner without help (to be observed).

**Closest siblings and difference:** Acrefolio (home-system service tracking) and HullLedger (vessel service and
expiry) share tokens and the free / Pro model. CertOak differs in:
- *Information hierarchy:* a counter strip and a per-certification instrument with a computed pace, not a
  due-date ordering of service cards (Acrefolio) or an hour meter with tabs (HullLedger).
- *Screen composition:* a circular dial and recessed readout wells, with a ruled ledger table below, not
  survey cards with a status rail (Acrefolio) or a nautical chart with compass rose (HullLedger).
- *Typography:* sans throughout with condensed caps labels and tabular figures; no serif (Acrefolio) and no
  Futura or italic soundings (HullLedger).
- *Imagery:* the 60-graduation cycle dial, not a survey line or a chart rule.
- *Motion and interaction:* no motion and colour-only press feedback, against Acrefolio's card press scale.

**Anti-patterns:** (1) No claim that credits are accepted, approved or certified, and no compliance or legal
advice; "submitted to issuer" is an owner-set status. (2) No colour-only status. (3) No issuer logos or
trademarks in UI, icons or screenshots. (4) No decorative animation, no settings-list home screen and no
text-only empty state. (5) No requirement database or suggested targets: the owner enters every requirement.

## Added in run 20261213-0844

Built in this branch and covered by unit tests for the pure logic; not yet checked on a device. Each needs its own QA check on the candidate that ships it.
- Credits-by-category strip on the cycle screen, summing counted entries only, so the categories total the
  Logged readout.
- "Log again" on an existing entry: copies title, provider, category and credits only. Never copies evidence,
  note or status, and the new entry starts as Logged.
- Spoken dates for screen readers: ledger and cycle labels read dates as "4 December 2029" instead of ISO
  `2029-12-04`.
- An evidence-gaps row under the ledger total: the count of counted entries with no evidence reference, shown in the
  neutral muted colour with a warning symbol and the words, never colour alone.

## Added in run 20261216-2012

- Entry form credit stepper: 48pt −/+ keys move credits by 0.25 (clamped to 0.25 … 9,999.75); preset chips 0.5, 1, 2,
  4 and 8 in the squared cycle-chip style, selected chip inverted (ink fill). The text field stays for any other value.
- Recent activities: on a new, empty entry (no Log-again draft) up to four chips under Activity offer the newest
  distinct activities for this certification. A tap fills title, provider and category only, never credits,
  evidence, note or status.
- Restore confirmation names the backup date and its counts, the counts on the device now, and warns when the backup
  holds fewer credit entries. Cancel stays first.
- Dashboard counters speak full sentences ("1 cycle ending within 90 days"); the visible label is "within 90 days".
- App Store listing translated into de-DE, fr-FR, es-ES, pt-BR, it, nl-NL and ja with translated subscription terms.
  The app UI stays English and each listing says so.

## Performance budgets (targets, not yet measured)

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: normal is 3 certifications
with 200 entries (Pro); demanding is 50 certifications with 2,000 entries. Flow: cold start, open a certification,
log credits, return home and check the counters. Free plan uses one certification.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 45 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 50 }
}
```
