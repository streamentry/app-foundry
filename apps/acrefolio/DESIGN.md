# Acrefolio — product-specific design brief

Status: written 2026-12-13 by the app-improve cycle from the shipped 1.0.0 build (live on the App Store since
2026-12). It records the direction the app already follows; every audience and usability statement is an
**assumption** until target users are observed. Human design review: pending.

**Audience / accessibility needs:** Owners of rural homes on septic, a private well, propane or a standby generator,
often older, who see a contractor once every one to three years and forget when. They read at arm's length, may
use large system text, and some use VoiceOver or TalkBack. They need dates spoken as dates, status in words, 44pt /
48dp targets, and contrast of 4.5:1 or better for text in both themes.

**One job the first screen must accomplish:** Show which system needs service next, and how soon, in one glance;
one primary action adds a system (or, inside a system, logs a service).

**Current alternative and point of improvement:** A sticker on the tank lid, a paper folder of invoices, or a
general reminders app that knows nothing about the last service. Acrefolio keeps the dated history and works the
next due date out from the owner's own interval, so after each service the next date is right without retyping.

**Design thesis and enduring principles:** *A land-survey notebook for the parcel.* Each system is a dated service
card with a status rail and a stamped status word; its history is a vertical survey line. What should endure: the
owner's own dates and intervals (Acrefolio never suggests one), status that is always a word plus a symbol, and a
history that is never rewritten. Colours and platform materials may evolve.

**Information architecture and primary interaction:**
1. Home ("Property systems"): parcel-log header with today's date, a three-figure tally (systems / overdue / due
   within 30 days), then service cards sorted overdue → due soon → on track → no date. Footer: Add system.
2. System detail: kind tile and name, a NEXT DUE box (date, stamp, "Due in N days", a progress line from the last
   service to the due date, and how the date is set), then the service history timeline. Footer: Log service.
3. Service form and system form: native pickers and chips; free text only for name, contractor, cost and notes.
   Under Contractor, up to four outlined chips reuse earlier contractors (this system's first, newest first). The
   work date cannot be after today (picker and save both refuse it).
4. Settings: plan, reminders (Pro), CSV export, backup and restore (Pro), delete all, privacy and support.
5. Pro: perks and the two store subscriptions (top-5 cohort; keeps billing).

Due-date rule: an owner-set date applies until a service is logged on or after it; then the repeat interval (if
any) takes over from that service. The stored date is never changed by the app.

**Composition:** One content column, at most 720pt wide on iPad and landscape. Header, tally strip, cards. The
NEXT DUE box is the visual anchor on detail screens; the tally strip is the anchor on home.

**Typography:** Serif (Georgia / Android serif) for titles and card names; monospace (Menlo / monospace) for dates,
figures and stamps, so dates line up like a ledger; system sans for body. Titles scale with Dynamic Type; nothing
caps font scaling.

**Semantic light / dark colours** (`src/ui/palette.ts`, contrast unit-tested in `tests/palette.test.mjs`):
- Light: canvas `#EFEADB`, paper `#FBF8F0`, ink `#1E2A1C`, muted `#55604F`, rule `#CFC6AE`, accent `#355E32`,
  overdue `#A1321F`, soon `#8A4F12`, scheduled `#355E32`.
- Dark: canvas `#11150F`, paper `#1B2117`, ink `#ECEFE3`, muted `#B2BAA6`, rule `#3A4434`, accent `#9CCB8F`,
  overdue `#FF9A85`, soon `#F1B872`, scheduled `#9CCB8F`.
Brick is reserved for overdue and destructive actions; clay for due soon. Status is always stamp word + symbol.

**Shape and density:** Squared 4pt corners and 1pt rules, like a field notebook. Cards carry a 6pt status rail.
Medium density: one card per system with at most two lines under the title.

**Icons and imagery:** `@foundry/icons` only (SF Symbols / Material Symbols), semibold at 13–20pt in controls,
light for large empty-state symbols. Kind symbols: septic `home`, well/sump/softener `drop`, propane `flame`,
generator `bolt`, other `wrench`. Status: overdue `overdue`, soon `soon`, on track `ok`, no date `calendar`. The app
icon is an original in-repo SVG (`assets/icon.svg`). No stock photos or illustration.

**Motion and reduced motion:** Cards scale to 0.985 on press; native stack transitions; success haptic on save,
selection haptic on a contractor chip. No decorative animation; the due progress lines (4pt on home cards, 6pt in
the NEXT DUE box) are static. Reduced motion changes nothing essential.

**States:** First run shows a drop symbol, "Start with one system." and the Add system action. A system without
services shows "No services yet." with a wrench. Loading shows a labelled spinner. A database error shows a banner
with the reason. Restore shows what the backup holds, offers "Back up first", and replaces only after confirmation. Leaving a form
with unsaved edits asks "Discard changes?" (Keep editing / Discard); a successful save or delete never asks.
Pro without store products shows a "not available" notice, never a broken button.

**Accessibility:** Each card is one button whose label reads name, kind, due wording and the spoken due date
("4 December 2029"). The NEXT DUE box is one element with the full sentence. History rows read work, spoken date,
contractor, cost and note. After a service is saved or deleted, screen readers hear "Service saved. Next due
4 December 2029." (or "No next due date set."). Progress lines are hidden from screen readers. Tallies read "N due within 30 days" rather than the ≤ glyph.

**Platform differences:** Native stack with swipe-back, `Alert` confirmations, OS date picker (inline on iOS,
dialog on Android), system share sheet, 44pt iOS / 48dp Android targets, Android hardware back.

**Localization / RTL / Dynamic Type:** English only today. Layout uses row direction without fixed left/right
offsets; card text wraps without truncation at the largest sizes. Currency is the owner's own, exact to the cent.

**Usability targets:** A new owner adds a septic system with a 36-month interval and logs the last pump-out in
under 90 seconds; after logging a service, the next due date on home is correct without any further edit.

**Closest siblings and difference:** CertOak (certificate expiry) and HullLedger (boat service) share tokens and
the free/Pro model. Acrefolio differs in hierarchy (system cards by due date with a tally strip, not a certificate
wallet or engine-hours meter), typography (serif + ledger monospace), shape (squared notebook rules and status
rail), and imagery (land-survey kind symbols and the survey-line history).

**Anti-patterns:** (1) No suggested service intervals or water-safety, health, environmental or code advice.
(2) No colour-only status. (3) No settings-list home screen or text-only empty state.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: normal is 3 systems and 30
services; demanding is 50 systems and 2,000 services. Flow: cold start, open a system, log a service, return home.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 220, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 260, "downloadMiB": 45 }
}
```
