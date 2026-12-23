# BorderBook — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Remote workers, frequent travellers and people living between two countries who
must keep their own count of days per place and watch foreign account balances against figures an adviser or a
government page gave them. They plan trips weeks ahead and check on a train. Clear numbers at a glance, readable
calendars at large text, nothing conveyed by colour alone, and no account numbers or passport numbers stored.

**One job the first screen must accomplish:** Show, for each rule the user set, days used and days left in its window
today, and log the trip just taken.

**Current alternative, point of improvement, and competitor screenshots:** A spreadsheet of entry and exit stamps and
a calculator, or apps that track location in the background. BorderBook counts days from trips the user types, across
several places and rule windows the user defines, and can preview a planned trip against those windows. Competitor
captures: TODO (human). Overlap with the draft DayTally must be resolved before release.

**Design thesis and enduring principles:** *The passport page.* The home screen is a stack of rule gauges (a stamp-like
arc showing used of limit) above a horizontally scrolling year band: one cell per day, each filled with the place's
pattern and two-letter code. The user sees both the count and the shape of their year. What should endure: dates the
user typed, their rules labelled "you set this", inclusive counting stated in words, and no advice.

**Distinct content hierarchy / primary action flow:**
1. Home: rule gauges (arc with "used 74 of 183 · 109 left"), then the year band with today marked. Primary action:
   Add trip. Each gauge that is not over adds one muted line with the `soon` symbol: "From today: 23 days in a row
   (to 8 Jan)", the longest stay from today that keeps that rule at or under its limit on every day (`roomFrom`,
   400-day horizon; "over at once" at 0; "limit not reached in 400 days" beyond). Trip rows lead with a place badge,
   the same pattern and code as the place's year-band cell (decorative to screen readers).
2. Trip: place (ISO 3166-1 alpha-2 picker with the localized name), entry date, exit date (optional while still
   there; open trips count through today), note. Trips may not overlap in the same place; overlapping places on one
   date (travel days) are allowed and both are counted only if the rule's counting mode says so. An open trip's form
   offers End today (one tap, exit = today, same overlap check); turning off Still there starts the exit picker on
   today. Under the dates one muted line with the `calendar` symbol states the calendar span as the dates change
   ("12 calendar days, entry and exit dates included"; open trips "n days so far, through today"), a span, not a rule
   count. After a successful save, VoiceOver/TalkBack hears "Trip saved. <rule>: n left." for up to three changed
   rules.
3. Rule (all user-entered, none shipped): name, places (one or more), limit in days, window type: ROLLING (N days
   ending today: [today − (N − 1), today]), CALENDAR_YEAR, or FIXED (start and end dates, inclusive); travel-day mode:
   count arrival and departure days, arrival only, departure only, or neither.
4. Counting: used = number of distinct local dates in the window on which the user was in any of the rule's places,
   after applying the travel-day mode. Left = limit − used (negative shown as "over by n"). States per rule: WITHIN
   (left > 14), NEAR (1–14 left), AT_LIMIT (0), OVER (< 0). Thresholds for NEAR are a user setting (default 14 days,
   labelled as a display choice, not a rule).
5. Plan: add a planned trip (dashed cells on the year band). The preview recomputes each rule's peak used across the
   planned dates and shows the first date a rule would go OVER. Planned trips become real only when the user confirms.
6. Balances: accounts with a label (no account numbers), currency, and dated balance entries (cents). Year high-water
   per account = max balance entered in that calendar year. Threshold check: user enters a threshold amount and
   currency and an exchange rate per currency per year (integer micro-units: rate × 1,000,000, "you set this").
   Converted = round-half-up(balance × rateMicros / 1,000,000) after aligning minor-unit exponents. Aggregate high
   water = Σ converted per-account high-waters, shown as "above your threshold by $X" or "below by $X".
7. Share: PDF year summary (trips table, per-rule counts, balance high-waters) and CSV of trips and balances.
8. Settings: NEAR threshold, home currency, JSON backup and restore (whole collection validated, oversized or
   malformed rejected), CSV export, delete all data (confirmed twice), privacy and support links, scope note: "Your
   own counts. Not tax, residency or immigration advice."

**Typography / type scales / number treatment:** A sturdy serif (`Georgia` iOS, `serif` Android) for rule names, the
system sans for everything else; "days left" 34pt tabular; year-band cells carry 10pt bold two-letter codes.

**Semantic light + dark palettes:** Parchment and stamp-ink violet (workers verify every pair at ≥ 4.5:1 and adjust
minimally).
- Light: canvas `#F4EFE6`, panel `#FFFDF8`, well `#ECE5D9`, ink `#1E1A16`, muted `#59504A`, rule `#DCD2C2`,
  accent `#4A3A8F`, onAccent `#FFFFFF`, within `#1E6B3A`, near `#8A5A00`, over `#AE2328`, planned `#5E6670`.
- Dark: canvas `#13110E`, panel `#1C1915`, well `#27231D`, ink `#F2EDE4`, muted `#B5ACA0`, rule `#383229`,
  accent `#BDB0F5`, onAccent `#1A1240`, within `#7FD19A`, near `#F0C070`, over `#FF9C9C`, planned `#A8B0B8`.
  Place fills in the year band use patterns (solid, diagonal, dots, cross) plus the code, never hue alone.

**Shape / spacing / density:** Gauges are 240° arcs with a 10pt stroke inside 12pt-radius panels with a thin
perforated top edge (stamp feel, drawn with dashes). Year-band cells are 28pt squares, 2pt gaps; high density there,
low density elsewhere.

**Art direction, image roles, and sources:** No photography, no flags (flags are not places and raise originality and
political issues). Icons: `travel`, `calendar`, `gauge`, `location`, `money`, `warning`, `soon`, `ok`, `history`.
App icon concept: a round stamp outline with a short arc gauge inside and a row of small squares beneath (no letters).

**Motion and reduced-motion equivalent:** Saving a trip animates new cells filling left to right over 200ms and the
gauge arc sweeping to its new value. Reduced motion: cells and arc update instantly.

**First run, empty, loading, success, offline, error and recovery states:** First run: explain that rules are entered
by the user, then "Add a rule" or skip. Empty home: travel symbol, "No trips yet", Add trip. No rules: gauge area
shows "No rules set" and Add rule. No network states. Invalid dates (exit before entry, overlap) are blocked inline
with the conflicting trip named. Unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack, modal sheets, OS date range pickers, `Alert` for delete,
share sheet. No location permission is ever requested. Android uses Material Symbols via `@foundry/icons`.

**Localization / RTL / dynamic-type checks:** Place names from `Intl.DisplayNames`; dates via `Intl.DateTimeFormat`;
the year band runs from the leading edge in RTL. At large text the band switches to a month list with counts.

**Usability targets:** Logging a trip takes under 30 seconds. A user can tell whether a planned two-week trip breaks
any rule in under 20 seconds. Day counts match a hand count on every test calendar, including leap years.

**Three design anti-patterns / explicit do-not-copy list:** (1) No residency, visa, tax-treaty, FBAR/FATCA or PFIC
logic, forms or advice; no shipped limits. (2) No background location, bank links or account numbers. (3) No flags or
colour-only place coding.

**Differences from closest apps (four of six dimensions):** vs DayTally draft: *hierarchy* (several rule gauges vs one
trip count), *composition* (gauge stack over a year band vs a single counter), *typography* (serif rule names),
*interaction* (planned-trip preview). vs ShiftCalendar: days are places with rules, not work shifts. vs the trades
cohort: no line items, totals bar or documents.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 10 years, 1,500 trips across 40
places, 8 rules, 20 accounts with 2,400 balance entries. Flow: open the app, add a trip, preview a planned trip
against all rules, make the year PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
