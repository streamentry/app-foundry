# IEPBinder — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Parents and guardians of a child with an IEP, 504 plan or private therapy, who sit
through school meetings, field calls about incidents, and pay therapists up front then claim reimbursement. They are
overloaded and switch between three kinds of paper. Clear sections, short fields, reminders of what was promised,
status in words. Minimal identifiers by design: child by first name or initials; no student ID, diagnosis codes or
insurance member numbers.

**One job the first screen must accomplish:** Show what is open across the binder (action items due, claims awaiting
reimbursement, recent incidents) and add a note to the right tab.

**Current alternative, point of improvement, and competitor screenshots:** A physical three-ring binder, email
threads and a spreadsheet of receipts. IEPBinder keeps the same three sections on the phone, turns meeting promises
into dated action items with owners, and tracks each therapy claim from paid to reimbursed. Competitor captures: TODO
(human).

**Design thesis and enduring principles:** *The binder with tabs.* Section tabs stand out from the leading edge like
real binder dividers (Meetings, Incidents, Claims, plus Overview), each with its own tint, label and symbol. Tapping
a tab turns the page with a horizontal slide. The Overview page is a cover sheet with three counts. What should
endure: the user's own notes, promises tracked to a date and owner, integer cents, and no legal content.

**Distinct content hierarchy / primary action flow:**
1. Overview (cover sheet): child selector, three count blocks (Actions due 3 · Claims open $420.00 · Incidents this
   month 2), then "Due next" action items. Primary action: Add, which asks which tab.
2. Meetings: date, type (IEP, 504, evaluation, progress, other), attendees by role (teacher, case manager, therapist,
   administrator, other; names optional), notes (free text), action items: text, owner role, due date, done.
   Action states: OPEN → DONE, or OPEN → DROPPED (reason). Overdue = OPEN and due < today (local date).
3. Incidents: date and time, what happened (short), where, reported by (role), how the user learned (call, email,
   note home, child, other), follow-up needed (toggle) and follow-up note. States: LOGGED → FOLLOW_UP → CLOSED.
4. Claims (superbill tracker): service date, provider label, service label (user text; no code list shipped), charged
   (cents), paid to provider date, submitted date, reimbursed (cents). Outstanding = charged − reimbursed (never
   below 0; over-reimbursement shown as a note). Machine: UNSUBMITTED → SUBMITTED → REIMBURSED (reimbursed = charged)
   or PARTLY (0 < reimbursed < charged) or DENIED; DENIED or PARTLY → RESUBMITTED → same outcomes; any → CLOSED
   (reason). Follow-up date is user-entered.
5. Share: PDF meeting summary (attendees, notes, action items), PDF claims table for a date range with totals, CSV of
   all three tabs.
6. Children: first names; each has its own binder.
7. Settings: children, currency, JSON backup and restore (whole collection validated; malformed or oversized rejected;
   nothing overwritten without confirmation), CSV export, delete all data (confirmed twice), privacy and support
   links, scope note: "Your notes. Not legal, educational or insurance advice."

**Due dates and follow-ups (2026-12-17):** the action form offers "Quick dates" chips (Tomorrow, 1 week, 2 weeks, 30
days) above the OS date picker, because promises are usually made as "in two weeks". Open action rows say how far the
date is in words ("3 days late", "Due tomorrow") beside the date. A claim's user-entered follow-up date raises a bell
"Follow up" chip on its row once it arrives, and the cover sheet's Claims and Incidents blocks say how many need
follow-up (bell, dueSoon colour, plus a word). No notifications are scheduled.

**Typography / type scales / number treatment:** Tab labels 13pt semibold, rotated 0° (horizontal) inside tall tabs
for legibility; page titles 28pt serif (`Georgia` iOS, `serif` Android); body 17pt sans; money tabular.

**Semantic light + dark palettes:** Cool paper and binder navy, with three tab tints (workers verify every pair at
≥ 4.5:1 and adjust minimally).
- Light: canvas `#EEF0F6`, panel `#FFFFFF`, well `#DFE3EE`, ink `#141826`, muted `#464E63`, rule `#CCD2E0`,
  accent `#26407A`, onAccent `#FFFFFF`, done `#1E6B3A`, dueSoon `#8A5A00`, overdue `#AE2328`, closed `#5E6670`;
  tab tints (backgrounds behind ink text): meetings `#DCE6FA`, incidents `#FBE3D6`, claims `#DDF0E2`.
- Dark: canvas `#0F121B`, panel `#171B27`, well `#212737`, ink `#ECEFF7`, muted `#A8B0C6`, rule `#2E3548`,
  accent `#A9BEF5`, onAccent `#0D1A3D`, done `#7FD19A`, dueSoon `#F0C070`, overdue `#FF9C9C`, closed `#A8B0B8`;
  tab tints: meetings `#24314F`, incidents `#4A2E22`, claims `#1F3A2A`.

**Shape / spacing / density:** Tabs are 56pt wide, 88pt tall, with an 8pt rounded outer corner and square inner edge,
stacked on the leading edge; pages have three faint punched-hole circles in the margin (decorative, hidden from
screen readers). Medium density inside pages.

**Art direction, image roles, and sources:** No photography, no school logos, no child figures. Icons: `people`
(meetings), `warning` (incidents), `receipt` (claims), `checklist`, `calendar`, `overdue`, `done`, `learning`.
App icon concept: a binder spine with three offset tabs and two ring holes (no letters).

**Motion and reduced-motion equivalent:** Switching tabs slides the page 200ms horizontally from the tab's side.
Completing an action item strikes it through over 120ms with a success haptic and is then spoken ("Done: …"); claim
submissions and outcomes are spoken after the save resolves, never on failure. Reduced motion: instant page swap and
strike.

**First run, empty, loading, success, offline, error and recovery states:** First run: child's first name or initials
(required, one field), currency. Each empty tab: its symbol, one line ("No meetings yet"), and its Add button. No
network states. Strict money parse; an unreadable database offers backup export before reset.

**Platform differences and native components:** Native stack inside each tab, modal sheets for entries, OS date and
time pickers, `Alert` for drop/close/delete, share sheet. On phones narrower than 360pt the tab column collapses to a
top segmented control. Android uses Material Symbols via `@foundry/icons`.

**Localization / RTL / dynamic-type checks:** Currency and dates via `Intl`; comma-decimal input accepted. Tabs move to
the trailing edge in RTL. At the largest text sizes tabs become a top segmented control with symbol and word.

**Usability targets:** Capturing three action items during a meeting takes under 90 seconds. A parent finds every
overdue promise in one tap. Claims outstanding match a hand total to the cent.

**Three design anti-patterns / explicit do-not-copy list:** (1) No statute citations, rights explanations, legal or
advocacy claims. (2) No automated claim submission, insurer lookup or diagnosis/procedure code lists. (3) No student
IDs, photos of children or school data imports.

**Differences from closest apps (four of six dimensions):** vs ParentLog: *composition* (binder tabs with page turns vs
a single timeline), *hierarchy* (cover-sheet counts vs week strip), *typography* (serif page titles), *imagery* (tabs
and ring holes vs spine and nodes). vs CareLedger: a three-section binder for a child, not a stage journey for bills;
claims are reimbursements the parent already paid.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. Human review pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 2 children, 120 meetings with 900
action items, 500 incidents and 1,200 claims. Flow: open the app, add a meeting with three action items, mark a claim
partly reimbursed, make the claims PDF.

```json
{
  "ios": { "coldStartP90Ms": 1500, "feedbackP95Ms": 100, "slowFramesPercent": 2, "peakMemoryMiB": 230, "downloadMiB": 40 },
  "android": { "coldStartP90Ms": 2200, "feedbackP95Ms": 150, "slowFramesPercent": 4, "peakMemoryMiB": 280, "downloadMiB": 45 }
}
```
