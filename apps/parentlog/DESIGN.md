# ParentLog — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Separated parents who share care and want a calm, factual record of handovers,
incidents and shared costs, often written right after a stressful moment, sometimes with a child in the car. Short
inputs, pickers over typing, no red alarm styling, a tone that discourages venting, and status in words. Minimal
identifiers by design: children by first name or initials, the other parent by a label the user chooses; no school,
address or photos of children.

**One job the first screen must accomplish:** Log what just happened (a handover, an incident, an expense) in under a
minute, with the time captured automatically.

**Current alternative, point of improvement, and competitor screenshots:** Notes app, texts and a spreadsheet, or
paid two-party co-parenting platforms that need both parents to sign up. ParentLog is a private single-device log:
quick structured entries, a running balance of shared expenses, and a dated PDF. Edits are recorded as revisions.
Competitor captures: TODO (human).

**Design thesis and enduring principles:** *The quiet timeline.* One vertical day spine runs down the screen; each entry
is a short node on it (time, type symbol, one line). A week strip at the top shows handover dots per day so missed or
late handovers are visible as gaps. The tone is a notebook, not a case file. What should endure: facts with times,
revisions instead of overwrites, integer cents, and no claim the record proves anything.

**Distinct content hierarchy / primary action flow:**
1. Home: week strip (seven days, handover dot states; Earlier week / Later week buttons step back up to 52 weeks and a header reads the range) over the timeline, newest at top. Primary action: Log, which
   opens a three-way picker: Handover, Incident, Expense (plus Note). Under the week strip, one muted line counts the
   last 30 days of handovers by outcome (symbol + number + word, zeros left out); tapping it shows Late.
2. Handover: scheduled time, actual time (default now), place label, child(ren), outcome. Late minutes =
   max(0, actual − scheduled) in whole minutes. Outcome: ON_TIME (late = 0), LATE (> 0, label shows "12 min late"),
   MISSED, CANCELLED_AHEAD (with who cancelled: me / other parent label). Grace minutes are a user setting with no
   default value shipped (0 until set). A new handover is pre-filled from the last one (place, children, scheduled
   clock time on today) with a quiet "From your last handover" line; never the outcome or actual time.
3. Incident: date-time, category picker (communication, schedule, health, school, safety, other), what happened
   (one short field, 500 characters, with a hint "Facts: who, what, when"), children involved, follow-up.
4. Expense: date, category (school, medical, activities, clothing, childcare, other), amount (cents), who paid (me /
   other parent), split share in basis points the user enters per expense or as a saved setting ("you set this"; no
   default). Other parent's share = round-half-up(amount × bp / 10,000). Reimbursement machine: OWED → REQUESTED →
   SETTLED, or DISPUTED → SETTLED or WAIVED. Balance = Σ shares owed to me − Σ shares I owe, unsettled only.
5. Revisions: every entry keeps its creation timestamp. Editing creates a new revision (timestamp, changed fields);
   the original remains. Deleting an entry marks it WITHDRAWN with a reason, visible in history; only "delete all
   data" removes records. Label: "Private log on this phone. Not tamper-proof."
6. Share: dated PDF for a chosen range (entries in time order, revision marks, expense table and balance), footer
   "Created by the user in ParentLog on <date>. Not verified by any third party." CSV of all entries.
7. App lock: optional device biometrics/passcode via `expo-local-authentication`; screenshots are not blocked.
8. Shared expenses: the balance panel, then status chips (Owed, Requested, Disputed, Closed with symbol, word and count) that filter the list when two or more statuses are in use.
9. Settings: under Your data, one muted line says when a backup file was last made, with a warning symbol after 30 days; children (first names), other parent label, grace minutes, split share, currency, JSON backup and restore
   (whole collection validated; malformed or oversized rejected; no merge without confirmation), CSV export, delete
   all data (confirmed twice), privacy and support links, scope note: "A personal record. Not legal advice."

**Typography / type scales / number treatment:** A humanist system sans; timeline times 15pt tabular in muted; entry
lines 17pt regular; the balance 28pt tabular. No bold all-caps headings; calm weight contrast only.

**Semantic light + dark palettes:** Warm sand and umber (workers verify every pair at ≥ 4.5:1 and adjust minimally).
Red appears only for MISSED, always with a symbol and word.
- Light: canvas `#F4F1EC`, panel `#FFFFFF`, well `#E8E2D9`, ink `#1D1915`, muted `#574F47`, rule `#D9D1C6`,
  accent `#6B4423`, onAccent `#FFFFFF`, onTime `#1E6B3A`, late `#8A5A00`, missed `#AE2328`, revised `#5E6670`.
- Dark: canvas `#12100D`, panel `#1B1814`, well `#26221C`, ink `#F2EEE8`, muted `#B4AA9E`, rule `#373129`,
  accent `#F0C29A`, onAccent `#2A1608`, onTime `#7FD19A`, late `#F0C070`, missed `#FF9C9C`, revised `#A8B0B8`.

**Shape / spacing / density:** Spine is a 2pt rule at the leading third with 14pt nodes; entries are borderless text
blocks, not cards. Week strip cells are 44pt circles. Soft 20pt radius on sheets only. Medium-low density.

**Art direction, image roles, and sources:** No photography, no child figures or family silhouettes. Icons:
`handover` (new: two arrows exchanging), `note`, `receipt`, `warning`, `calendar`, `clock`, `history`, `locked`,
`done`. App icon concept: a vertical line with three nodes, the middle one a pair of curved arrows (no letters).

**Motion and reduced-motion equivalent:** A new entry drops onto the spine with a 160ms fade and slide; the week dot
fills. Reduced motion: appears instantly. Success haptic on save; never on MISSED. After a save, VoiceOver/TalkBack announce
what was recorded.

**First run, empty, loading, success, offline, error and recovery states:** First run: children's first names and the
other parent's label (both skippable), optional app lock. Empty home: timeline symbol, "Nothing logged yet", Log. No
network states. Failed lock falls back to device passcode. Unreadable database offers backup export before reset.
Leaving a form with unsaved changes asks "Discard changes?" (Keep editing / Discard); an unchanged form closes
silently.

**Platform differences and native components:** Native stack, bottom sheet for the type picker, OS date and time
pickers, `Alert` for withdraw and delete, share sheet. Face ID usage string on iOS; BiometricPrompt on Android.
Android uses Material Symbols via `@foundry/icons`.

**Localization / RTL / dynamic-type checks:** Dates and times via `Intl.DateTimeFormat` with the device time zone
stored per entry (UTC offset) so a PDF made later shows the original local time. The spine moves to the trailing
side in RTL. At large text the week strip wraps into two rows.

**Usability targets:** A handover is logged in under 20 seconds, an expense in under 30. A user finds all late
handovers in a month in under 15 seconds. Balances match a hand total to the cent.

**Three design anti-patterns / explicit do-not-copy list:** (1) No "court admissible", "evidence", "verified" or
tamper-proof claims; no legal advice or custody calculations. (2) No messaging, AI tone rewriting or second account.
(3) No silent edits or hard deletes of single entries.

**Differences from closest apps (four of six dimensions):** vs baby-feeding-log: *hierarchy* (week handover strip and
balance vs feed timer), *composition* (single spine timeline vs session cards), *interaction* (revision history and
withdraw vs edit in place), *typography* (calm muted times, no large counters). vs CareLedger: a timeline of events,
not a stage journey of paperwork.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 3 years, 1,600 handovers, 400
incidents, 900 expenses and 1,200 revisions. Flow: open the app, log a late handover, log an expense, make a
three-month PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
