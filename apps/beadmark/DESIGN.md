# BeadMark — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Welding inspectors and fabrication-shop QC leads who log visual inspections joint
by joint and must know which welders are still in continuity for each process. They work in shops and on sites,
sometimes with gloves, and need large accept/reject controls.

**One job the first screen must accomplish:** Show welders whose process continuity is lapsing or has lapsed, and
offer to log an inspection.

**Current alternative, point of improvement, and competitor screenshots:** Paper weld maps, spreadsheets and
continuity logs kept separately. BeadMark derives continuity from the inspection log itself, so logging a weld
updates the welder's continuity automatically. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _Stamp it._ Each inspection is a ticket that ends with a large ACCEPT or
REJECT stamp. Each welder has a continuity bar showing the days since the last use of each process, against the
user's window. What should endure is that continuity is derived from records rather than typed, the window is set by
the user, and logged tickets are immutable (corrections are new tickets that reference the original).

**Distinct content hierarchy / primary action flow:**

1. Home: a Continuity board with welders sorted by soonest lapse. Each row shows the stamp ID, name, and per-process
   chips "GMAW · 142 d left" / "SMAW · LAPSED". Primary action: Log inspection. The Lapsed, Due soon and OK readouts
   are filters: tap one to keep only matching process chips and welders with a match, tap it again to show all, with
   selected border, SHOWING word and spoken selected state. Counts stay global; zero-count filters are disabled.
2. Log inspection (modal): project, joint ID, date, welder, process (SMAW, GMAW, FCAW, GTAW, SAW, other), position
   (free text), WPS reference (free text), result ACCEPT / REJECT. On REJECT, choose a defect type from an editable
   list (starter: porosity, undercut, crack, incomplete fusion, overlap, spatter, profile, other) and add a note.
   Corrections reference the original ticket.
3. Welder: identity, stamp, qualifications (process, positions, qualified on, note), continuity per qualified process,
   and ticket history with accept rate.
4. Projects: list. Project detail shows tickets, reject rate and a CSV export.
5. Settings: continuity window in days (default 180, labelled "editable — set this to your code or company
   procedure"), and a reminder lead time.
   Continuity rule: for each welder × qualified process, the last use is the latest ticket date for that welder and
   process, or the qualified-on date if there are no tickets. Lapse date = last use + window days. Status is OK, DUE
   SOON (within the lead days) or LAPSED. Rejected welds still count as process use, and the help text says so.

Reminders: optional local notifications before lapse.

**Typography / type scales / number treatment:** Heavy condensed stencil-like caps for the stamps (system condensed,
weight 900) and system body text. Day counts use tabular digits.

**Semantic light + dark palettes:** Steel and stamp ink.

- Light: canvas `#ECEDEE`, panel `#FFFFFF`, well `#DFE2E5`, ink `#15181B`, muted `#4B535B`, rule `#C3C8CD`,
  accent `#3D4B57`, accept `#1E6B3A`, reject `#AE2328`, soon `#8A4B00`, onAccent `#FFFFFF`.
- Dark: canvas `#0F1113`, panel `#181B1E`, well `#22262A`, ink `#ECEEF0`, muted `#B0B7BE`, rule `#353B41`,
  accent `#AFC2D3`, accept `#7FD19A`, reject `#FF9C9C`, soon `#FFBA73`, onAccent `#0D1720`.

**Shape / spacing / density:** Tickets have a perforated top edge (a dashed rule) and square corners. The stamp is a
rotated (−4°) bordered word. Continuity bars are 6pt tall.

**Art direction, image roles, and sources:** No imagery. The icon is an original weld bead ripple in a stamp ring (SVG
in-repo).

**Motion and reduced-motion equivalent:** On save, the stamp scales from 1.15 to 1 over 160ms with a success haptic.
With reduced motion it appears without scaling.

**First run, empty, loading, success, offline, error and recovery states:** First run asks the user to add a welder,
then log the first inspection. A welder without qualifications says "Add a qualified process to track continuity".

**Platform differences and native components:** Native stack, modal sheets, the OS date picker, `Alert` and the share
sheet.

**Localization / RTL / dynamic-type checks:** Stamps never clip and process chips wrap.

**Usability targets:** An inspector logs a rejected weld with a defect and note in under 40 seconds. The continuity
board matches a hand-kept log. With 60 welders and 10,000 tickets, lapsed or due-soon processes are isolated in one tap.

**Three design anti-patterns / explicit do-not-copy list:** (1) No AWS D1.1 / ASME IX acceptance criteria text or
claims of code conformance. (2) No editable past tickets. (3) No red/green-only status without words.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: continuity count
readouts became Lapsed/Due soon/OK filters with pure `filterContinuityBoard` tests; simulator captures recorded in
QA.md. Human review and five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 60 welders and 10,000 tickets.
Flow: open the app (continuity board), log a ticket, save.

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
