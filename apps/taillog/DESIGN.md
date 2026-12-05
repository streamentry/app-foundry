# TailLog — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Owners of light aircraft who track what maintenance is coming due by tach/Hobbs
hours and by calendar, and who keep a personal record of what their mechanic did. Many are older pilots, so they need
large type support and plain wording.

**One job the first screen must accomplish:** For the selected aircraft, show the next items coming due, ranked by
whichever comes first: hours or date.

**Current alternative, point of improvement, and competitor screenshots:** Paper logbooks with sticky notes,
spreadsheets, or fleet-maintenance services built for operators. TailLog gives an owner a "next due" strip computed
from their own intervals and the current tach. Competitor captures: TODO (human).

**Design thesis and enduring principles:** *Remaining, not elapsed.* Every item is shown as what is left: "12.4 hr"
or "38 days", whichever is sooner, with the binding limit marked. What should endure is user-defined intervals, hours
stored exactly in tenths, and the statement that this is a personal record and not the official logbook.

**Distinct content hierarchy / primary action flow:**
1. Home: aircraft switcher (tail number), current tach in a large figure with an Update tach action, then the Next
   due list sorted by urgency (OVERDUE / DUE SOON / OK, with remaining hours and/or days).
2. Update tach (modal): a new reading that must be ≥ the last reading (a decrease needs an explicit "correct reading"
   confirmation).
3. Item: name, interval hours (optional), interval months (optional), "due at end of calendar month" toggle, last
   done (date + tach), next due computed, and history of sign-off entries.
4. Log maintenance (modal): date, tach, description, performed by, certificate number (free text), items satisfied
   (multi-select, which resets each item's last done), and parts/notes.
5. Aircraft: tail number, make/model, serial, engine note, and item templates. The starter list is editable and
   carries no regulatory claims: "Annual inspection" (12 months, end of month), "Oil change" (50 hr), "ELT battery"
   (user sets), "Transponder check" (24 months, end of month) and "Pitot-static check" (24 months, end of month).
   Each is labelled "starter — confirm intervals with your mechanic and regulations".
Due computations: next hours = last tach + interval hours. Next date = last date + months, moved to the last day of
that month if the end-of-month toggle is on. Status uses user lead thresholds (default 10 hr / 30 days). Hours are
stored in integer tenths. Calendar math is done on date keys (YYYY-MM-DD) with no timezone drift.

Reminders: an optional local notification when a date-based item enters DUE SOON.

**Typography / type scales / number treatment:** Instrument-style tabular digits for hours (system font
`fontVariant: tabular-nums`, weight 600) and system sans. The tach figure is 48pt.

**Semantic light + dark palettes:** Navy panel and runway white.
- Light: canvas `#F1F3F7`, panel `#FFFFFF`, well `#E2E7EF`, ink `#0B1A2E`, muted `#4A5869`, rule `#C4CDD9`,
  accent `#1F4E8C`, ok `#1E6B3A`, soon `#8A4B00`, overdue `#AE2328`, onAccent `#FFFFFF`.
- Dark: canvas `#08111D`, panel `#0F1B2B`, well `#172538`, ink `#E9EEF6`, muted `#A8B5C6`, rule `#2A3A50`,
  accent `#8FB6EC`, ok `#7FD19A`, soon `#FFBA73`, overdue `#FF9C9C`, onAccent `#061325`.

**Shape / spacing / density:** Logbook columns (date | tach | entry) with a fine grid. Due rows have a left status bar
plus a word. Corners are 8pt.

**Art direction, image roles, and sources:** None. The icon is an original vertical stabilizer silhouette over
logbook lines (SVG in-repo). It must not resemble any manufacturer's logo.

**Motion and reduced-motion equivalent:** Native only.

**First run, empty, loading, success, offline, error and recovery states:** First run is "Add your aircraft", which
asks for the tail number and current tach and offers the starter items. An item with no interval shows "Set an
interval to see when it's due".

**Platform differences and native components:** Native stack, modal sheets, the OS date picker, multi-select via a
checkable list, `Alert` and local notifications.

**Localization / RTL / dynamic-type checks:** The tach figure scales, and due rows reflow to two lines.

**Usability targets:** An owner adds an aircraft with the 5 starter items and their last-done values in under 4
minutes, and identifies the next due item correctly.

**Three design anti-patterns / explicit do-not-copy list:** (1) No "airworthy" status or legal logbook replacement
claims. (2) No FAR/EASA text. (3) No silent tach decreases.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 3 aircraft, 40 items and 2,000
entries. Flow: open the app (next due), update the tach, log maintenance.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 45 }
}
```
