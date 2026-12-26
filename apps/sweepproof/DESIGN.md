# SweepProof — product-specific design brief

Status: engineering-candidate brief, 2026-12-06. Statements are **assumptions** until five target users are observed.
Source: `docs/research/2026-12-06-opportunity-scoring.md` (rank 3, "Commercial cleaning proof"). Price in that file is an
unvalidated hypothesis; the app launches free. The research flags adoption (crew must log visits) as the main risk, so
the log must be faster than texting the manager.

**Audience / accessibility needs:** Owners and crew leads of small commercial cleaning businesses (offices, clinics,
shops) who clean at night, often alone, with gloves and a phone clipped to a belt. They must show a property manager
that a contracted clean happened. Big targets, one-hand use, dark-room legibility, no colour-only meaning.

**One job the first screen must accomplish:** Show which sites are expected today and whether each is logged, and
start a visit in one tap.

**Current alternative, point of improvement, and competitor screenshots:** A text message to the manager, a paper sign-in
sheet, or a workforce suite built for large janitorial firms. SweepProof gives each site a checklist, a timed visit
record and a monthly report the manager can read. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _Expected versus done._ Each site declares which weekdays it should be
cleaned. Home is a short list of today's sites, each with a clear state: Expected, In progress, Done, Done with
issues, Missed. Missed is visible, not hidden, which is the accountability the property manager buys. What should
endure: a closed visit is an immutable record, the report shows skips and issues in words, and nothing is claimed
that the record cannot support.

**Distinct content hierarchy / primary action flow:**

1. Home: today's sites as cards with a state chip (symbol + word), expected-time window (optional), and the last visit
   date. A progress ring of sites done out of sites expected today. Primary action: Start visit (picks the site).
   Below the summary, **Recent issues** lists the issue results of the last seven days (task, site, note, date; at
   most five rows, each opening its visit). It is named "recent", not "open": the app has no resolved state.
   The site picker is a virtualised list (FlashList) so the 60-site budget stays fast. It opens on **Expected today**
   (count in the chip label), switches to **All sites**, searches by name, address, contact name or phone digits
   (spaces and punctuation ignored), and sorts expected sites first then by time window and name. No matches shows an
   EmptyState with Clear search; a day with nothing expected shows an EmptyState with Show all sites.
2. Site: under the state chip, a **four-week strip**: 28 day squares in rows of seven, oldest first, today ringed.
   Done is a filled done-colour square, done with issues a filled issue-colour square, missed an outlined square
   with a cross, expected an outline, not expected a well-colour fill, so shape carries the meaning as well as colour.
   The strip is one spoken element ("Last 4 weeks: 14 done, 2 with issues, 1 missed."). Then name, address, contact name and phone (the property manager), expected weekdays (seven toggles), optional
   expected window start/end (minutes since midnight, time pickers), and the checklist. Checklist areas are editable
   (Entry, Restrooms, Kitchen, Floors, Trash, Windows, Other; starter names only). Each area has tasks. Primary action:
   Start visit.
3. Visit: a timer starts at tap (stored start timestamp, survives restart; no background tracking, no GPS). Each task is
   Done, Skipped (requires a reason chip: no access, supplies, time, client request, other) or Issue (short note).
   Free-text notes. Cleaner name. "Finish visit" asks for confirmation and writes end time and duration in whole
   minutes. A visit not finished within 24 hours is shown as Unfinished and can be closed with an edited end time.
   Each sticky area header carries a done-all symbol button ("Mark the rest of <area> done") while the visit is in
   progress: it marks only that area's not-marked tasks Done, never touches Skipped or Issue, and a banner offers
   Undo for exactly those tasks. The visit header shows a stacked bar (done, skipped, issue, not marked) with a
   symbol-and-word legend instead of a sentence of counts; the bar is one spoken element. With VoiceOver or TalkBack
   each saved result, bulk mark and finished visit is announced ("Mop floors done. 4 of 10 marked.").
4. Closed visits are immutable. A correction is a new addendum entry on the visit (text + timestamp), never an edit.
   Void is allowed with a reason (stays in history, excluded from counts).
5. History: per site, visits newest first with date, duration, counts of done/skipped/issues. Missed days are derived
   from the site's expected weekdays and the dates with no non-void visit, and shown as Missed with the date.
6. Report: a monthly PDF per site (date range chosen): summary counts (expected days, visits, missed, issues, skipped with
   reasons), a per-visit table, issues list, and the exact wording "Generated from the cleaner's own records on this
   device. Times are as recorded by the phone. Not independently verified." Share via share sheet; text summary via
   `sms:`; email via `mailto:`.
7. Settings: business name and contact, week start, CSV export, JSON backup and restore, delete all data (confirmed
   twice), privacy and support links, one-line scope note. Settings shows when a backup file was last made. Today shows a
   dismissible banner with Back up when there are visits and no backup file has been made for 14 days (counted from
   the oldest visit if there has never been one). The share sheet does not report whether the file was kept, so the
   app says "made", never "saved" or "safe".
8. Not in this version: photos, GPS or geofencing, and NFC check-ins. Photos need a camera/photo-library permission and a
   storage and backup budget; they are a measured follow-up. The report makes no claim of verification beyond the
   phone's recorded times.

**Typography / type scales / number treatment:** System sans; state words 15pt bold with letter spacing; durations and
counts in tabular figures; the site name 20pt semibold. The progress ring figure 32pt.

**Semantic light + dark palettes:** Clean teal and slate (workers verify every pair at ≥ 4.5:1 and adjust minimally).

- Light: canvas `#EEF3F2`, panel `#FFFFFF`, well `#DDE7E5`, ink `#13201F`, muted `#465857`, rule `#C9D6D4`,
  accent `#0F6B63`, done `#1E6B3A`, issue `#8A5A00`, missed `#AE2328`, expected `#2F3E9E`, void `#5E6670`,
  onAccent `#FFFFFF`.
- Dark: canvas `#0D1514`, panel `#142120`, well `#1E302E`, ink `#E8F1F0`, muted `#9FB5B2`, rule `#2B403E`,
  accent `#7FD6CB`, done `#7FD19A`, issue `#F0C070`, missed `#FF9C9C`, expected `#9DB0FF`, void `#A8B0B8`,
  onAccent `#052420`.

**Shape / spacing / density:** Tall rows (64pt) with a large trailing task control (Done / Skip / Issue) at 48pt hit
height. 14pt panel radius. Checklist area headers sticky with a done count. Medium density.

**Art direction, image roles, and sources:** No photographs. Each area has a drawn pictogram from `@foundry/icons`
symbols. The progress ring is drawn with Views. App icon: an original broom sweep arc over a check mark inside a
rounded square (SVG in-repo).

**Motion and reduced-motion equivalent:** Setting a task state slides the pill 140ms with a selection haptic; finishing
a visit fires a success haptic and fills the ring over 200ms. With reduced motion everything jumps.

**First run, empty, loading, success, offline, error and recovery states:** First run: business name. Empty home: broom
symbol, "No sites yet", Add site. Site with no checklist: list symbol, "No tasks yet", Add task. No network states. An
unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS time/date pickers, `Alert` for
void/delete, share sheet for PDF, `Linking` for `sms:`, `tel:` and `mailto:`. Material Symbols on Android via
`@foundry/icons`. No notification permission in this version.

**Localization / RTL / dynamic-type checks:** Dates and times use the device locale and 12/24-hour setting. Weekday
names follow the locale and the user's week start. State words never truncate at large text; the three-state task
control wraps to a labelled list.

**Usability targets:** A crew lead logs a ten-task visit in under 90 seconds. Starting a visit takes two taps from a cold
launch; with 60 sites, the target site is found by typing the first letters of its name or address or filtering
Expected today without scrolling. A monthly report for one site is shared in under 30 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No claim that a clean "is verified", GPS-proven or
tamper-proof; no health, safety or compliance claims (no "disinfected", "OSHA", "audit-ready"). (2) No worker
surveillance: no location, no background tracking, no per-person scoring. (3) No editing closed visits; no hiding
missed days.

**Differences from closest apps (four of six dimensions):** vs `cleaning-schedule` prototype (household chores): _hierarchy_
(expected-versus-done per site vs a chore list), _composition_ (today's sites plus a progress ring vs a calendar),
_interaction_ (timed visit with Done/Skip/Issue vs checkbox), _imagery_ (site and area pictograms vs plain list). vs
DryTrace/FlareCheck: a recurring service log, not an inspection with dry goals or deficiencies.

**Date, owner and design-review evidence:** 2026-12-06, App Foundry agent draft. 2026-12-16: picker moved to a
virtualised list with search, Expected today/All scope, expected-first ordering and designed empty states; domain
search test added. Device captures and five-user timing still pending. 2026-12-26: four-week strip on the site
screen, Recent issues on Today, spoken state words on site cards, demo records for store screenshots (cycle run
20261226-2012). 2026-12-18: area done-all with Undo, visit result bar,
spoken result confirmations and the backup reminder (cycle run 20261218-2012); device and user checks still pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 60 sites, 3,000 visits, 40,000
task results. Flow: open the app, start a visit, mark ten tasks, finish, make the monthly PDF.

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
