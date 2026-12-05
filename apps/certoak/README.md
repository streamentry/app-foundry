# CertOak — IT Cert & CPE Tracker

Promoted from research idea `apps/ideas/cert-oak` (subscription cohort). A standalone Tini Apps product with its
own design, data model and subscription. The research prototype stays in `apps/ideas/` unchanged.

**Job:** record IT certification renewal deadlines, the continuing-education credits the owner earns, and a
reference to the evidence for each — then show, per certification, credits logged vs required, days to the end
of the cycle and the pace needed to finish on time.

Scope note: CertOak is deliberately about **IT certifications** (vendor and professional-body credentials with
CPE/CE cycles). It does not cover professional licences, CE for regulated health/legal professions, or
team/employer credential management — see the CertOak/CredRota overlap note in `AGENTS.md`.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.certoak`.
- Billing: on-device StoreKit / Play Billing via `expo-iap` through `@foundry/pro-access`. No server.
- Free: one certification, unlimited credit entries and cycles. Pro ($1.99/month, $19.99/year hypothesis):
  more certifications, local reminders (cycle end, fee due, pace slipping), CSV evidence ledger, JSON
  backup/restore. Records stay readable and editable if Pro lapses.

## Data model (`src/domain/certs.ts`)

- **Certification**: issuer (plain text), name, credential ID, earned date, optional annual minimum,
  optional annual fee due date and amount (integer cents), notes.
- **Cycle**: start, inclusive end, optional credits required. Exactly one open cycle per certification.
  "Start next cycle" archives the open cycle (`closedOn`) and opens a new one in one transaction —
  entries are never moved or deleted.
- **Credit entry**: date (not in the future), activity, provider, category (Training / Webinar /
  Conference / Teaching / Self-study / Other), credits stored as **integer quarter-credits** (1.25 → 5),
  evidence reference text, note, and an owner-set status: *Logged* or *Submitted to issuer*. There is
  no "approved"/"accepted" state by design.

Rules: only entries dated inside their cycle count (others are shown struck through, "not counted");
status is *Target met* / *On pace* / *Behind pace* (straight-line expectation minus 10% tolerance) /
*Ended short* / *No target*. Required pace = remaining ÷ months left, rounded up to 0.25, with
"everything remaining" when under a month is left and none once the cycle has ended. Annual minimums
are checked per cycle year counted from the cycle start. The "pace slipping" reminder is scheduled for
the first day the cycle would read *Behind pace* if nothing more is logged.

## Design

Precision instrument panel and evidence ledger. Cool slate canvas with graphite ink and a single signal
blue (dark mode: near-black panel with cyan signal); amber/red/green only for pace states, always with
the status word. Avenir Next / Avenir Next Condensed on iOS, sans-serif / sans-serif-condensed on
Android, tabular numerals everywhere. Signature elements: a 60-graduation cycle dial built from Views
(ticks fill with credits; a long needle marks time elapsed, so ahead/behind is visible at a glance and is
also read out as a sentence), graduated rules under headings, recessed readout wells and a ruled ledger
table. Palette contrast is unit tested (`tests/palette.test.mjs`).

### Icons

Native symbols via `@foundry/icons`, set like instrument keys: soft-cornered, recessed `well`-filled `IconButton`s
(signal colour, semibold 22pt) for Settings; the header carries a recessed square tile with `certificate`. Anchors:
`certificate` on the dashboard header, panels (beside the issuer) and cert header, `calendar` for cycles and dates,
`gauge` for the annual minimum, `document` for the evidence ledger, `attach` / `warning` marking evidence noted /
missing on each ledger row, `money` for fee dates. Status tags add a symbol (`ok`, `done`, `soon`,
`overdue`, `info`) between the indicator bar and the word. Counters on the dashboard each get a small symbol above
the figure. Empty states are horizontal: a well-tinted disc on the leading edge, one line, then the action.

## Boundaries

Requirements are entered by the owner. No issuer integration, no requirement database, no claim that
credits are accepted or approved, no compliance certification, no issuer trademarks in UI or icon.
CSV export guards against spreadsheet formula injection. Backups are validated as a whole (shape, bounds,
duplicate ids, foreign keys, one open cycle per certification, entry/cycle ownership, version) before a
confirmed, transactional replace.

## Run

```sh
npm install
npm run ios -w @foundry/certoak      # native build; expo-iap does not run in Expo Go
npm test -w @foundry/certoak
npm run typecheck -w @foundry/certoak
```

## Release status

See `STORE-LISTING-DRAFT.md` and `QA.md`. Not device-tested. Store submission needs explicit owner sign-off.
