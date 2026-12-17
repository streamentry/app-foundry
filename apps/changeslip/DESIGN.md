# ChangeSlip — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Statements are **assumptions** until five target users are observed.

**Audience / accessibility needs:** Small general contractors and trades who agree extra or changed work on site and
lose money when it is not written down. They need to capture a change in under a minute, while standing with the
client.

**One job the first screen must accomplish:** Show each project's revised contract sum and pending change orders, and
offer to write a new change order.

**Current alternative, point of improvement, and competitor screenshots:** Verbal agreements, texts or a carbon-copy
pad. Construction management suites are overkill. ChangeSlip numbers changes sequentially per project, never reuses a
number, tracks status, and keeps the revised contract sum current. Competitor captures: TODO (human).

**Design thesis and enduring principles:** _The carbon-copy slip._ Each change order is a numbered slip, stamped
CO-007, on warm yellow paper, with line items and a total. The project page is a running ledger: original contract,
plus or minus each approved CO, then the revised sum. What should endure is numbers that are never reused, integer
cents, the approval _record_, and void slips that stay visible.

**Distinct content hierarchy / primary action flow:**

1. Home: projects with the revised contract sum (large) and the count and total of pending COs. Action: New change
   order (pick a project). The header Search / Filtered key opens search over project name, client, address or notes
   and chips All, Pending COs (draft/sent exposure) or Changed (approved COs). A live Showing X of Y projects count,
   Clear action and No matching projects state keep the 150-project dataset reachable without scrolling.
2. Project: client and address, the original contract (integer cents), then the ledger. Approved COs add or subtract,
   and pending ones are shown greyed below. The revised sum = original + Σ approved. Pending exposure = Σ sent +
   draft.
3. Change order: number (assigned at creation and immutable), title, description of the change, reason (client
   request, hidden condition, design change, other), line items (description, quantity in hundredths, unit, unit
   price in cents, with line total = round-half-up(qty × price / 100)), credit toggle (negative), time impact in days
   (integer, may be 0), and status.
   Status machine: DRAFT → SENT → APPROVED or REJECTED. Any non-void CO can go to VOID, which requires a reason.
   APPROVED needs an approval record: approver name, date, method (in person, email, text, phone, other) and a note.
   The UI labels it "Approval record — not an electronic signature". Approved, rejected and void COs are read-only.
   Corrections are a new CO.
4. Share PDF of a single CO (slip layout) or the project ledger.
5. Settings: business name and contact shown on the PDF, the default tax rate in basis points (optional), CSV export,
   backup and restore.

**Typography / type scales / number treatment:** Typewriter-adjacent monospace for CO numbers and amounts (`Courier
New` on iOS, `monospace` on Android) and a system sans body. The revised sum is 34pt.

**Semantic light + dark palettes:** Carbon-copy yellow and graphite.

- Light: canvas `#F7F3E3`, panel `#FFFBEA`, well `#EDE6CC`, ink `#24211A`, muted `#5A5446`, rule `#D3CAA8`,
  accent `#6B4E16`, approved `#1E6B3A`, pending `#5A5446`, rejected `#AE2328`, void `#6A5F55`, onAccent `#FFFFFF`.
- Dark: canvas `#15130D`, panel `#1F1C14`, well `#2A261B`, ink `#F3EDD8`, muted `#BCB49C`, rule `#3E3827`,
  accent `#E2BE6E`, approved `#7FD19A`, pending `#BCB49C`, rejected `#FF9C9C`, void `#B3A898`, onAccent `#1A1404`.

**Shape / spacing / density:** Slips have a torn bottom edge (a zig-zag drawn with small rotated squares or a dashed
rule) and 2pt corners. The ledger is dense with right-aligned amounts.

**Art direction, image roles, and sources:** None. The icon is an original slip with a stamped plus/minus (SVG
in-repo).

**Motion and reduced-motion equivalent:** On a status change the stamp word appears with a 140ms scale. With reduced
motion it appears instantly.

**First run, empty, loading, success, offline, error and recovery states:** First run is "Add a project with its
original contract amount". An empty ledger shows "No change orders yet". Invalid money input is rejected (strict
parse, max 2 decimals, no negatives except via the credit toggle).

**Platform differences and native components:** Native stack, modal sheets, the OS date picker, `Alert` for
void/approve confirmations and the share sheet.

**Localization / RTL / dynamic-type checks:** Currency formatting via `Intl.NumberFormat` with the project's currency
code (default USD). Amounts never truncate.

**Usability targets:** A contractor writes a two-line CO and records the client's in-person approval in under 60
seconds. The revised sum matches a hand total to the cent. With 150 projects, a project is found by client, name,
address, note or Pending COs in under 2 seconds.

**Three design anti-patterns / explicit do-not-copy list:** (1) No "legally binding" or e-signature claims. (2) No
reusing or renumbering CO numbers, even after deletion of a draft. A deleted draft's number is skipped, and the gap
is explained in the ledger as "CO-004 deleted draft". (3) No floating-point money.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: home project search
and Pending COs / Changed filters added with pure `filterProjects` tests; simulator captures recorded in QA.md.
Human review and five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 150 projects and 3,000 COs.
Flow: open the app, open a project, create a CO, approve it, make the PDF.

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
