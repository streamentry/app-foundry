# FlareCheck: inspection walk and deficiency report

Rank 1 of the pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`). A standalone Tini Apps
product with its own design brief (`DESIGN.md`), data model and bundle ID `app.runlumi.tiniapps.flarecheck`.

**Job:** walk a building with a phone, answer each checklist item Pass / Deficient / N/A, keep deficiencies open
until they are corrected, show which sites are due, and share a PDF report the moment the walk ends.

## Scope disclaimer

FlareCheck records what the inspector enters and counts it. It is **not** a code-compliance, certification or legal
tool and never claims to be. The report says "Findings recorded by the inspector". Checklists ship as short,
generic, editable headings that the user owns; intervals are user-set. No code text or licensed tables are embedded.

## Target price and launch

- Target price **$49.99 per month is an unvalidated hypothesis.** Store listings show list prices, not revenue.
- Per the free-first policy in `AGENTS.md`, the app **launches free**: no billing library, no gate, no paywall and
  no subscription copy. A human decides after a few months of store analytics whether to add a subscription.

## Data model (`src/domain/`)

- **Site**: name, address, contact, interval in whole months (1 to 120), notes.
- **Template**: ordered sections of items. Ids are unique across a checklist. Starter: "General building walk"
  (9 headings, 30 items).
- **Inspection**: site, a JSON **snapshot** of the checklist (later template edits never rewrite history), date,
  inspector, `draft | finished`, finish date. Finished inspections are read-only; drafts autosave every answer.
- **Result**: item key, `pass | deficient | na`, severity (`minor | major | critical`) and note only when deficient.
  Unanswered items are "Not checked".
- **Deficiency**: derived when an inspection is finished, one per deficient result (site, item, severity, note,
  found date, corrected date and note). Corrected ones stay in history and can be reopened.
- **Schedule**: next due = date of the latest finished inspection + the site's interval (calendar months, clamped
  to month end). Status: overdue, due soon (30 days or fewer, a display threshold), scheduled, not yet inspected.
- **Reminders** (optional): 14 days before and on the due date at 9:00, local notifications only. Permission is
  requested only when the switch is turned on; the app works the same if it is denied.

Backups validate the **whole file** (shapes, bounds, duplicate ids, foreign keys, checklist membership, and that
deficiencies match deficient results of finished inspections) before a confirmed, transactional replace.
CSV cells starting with `= + - @` tab or carriage return are prefixed with `'`. The PDF HTML escapes every string.

## Recent UX improvement (2026-12-16)

- **Open deficiencies triage:** the list from the home count now has All / Critical / Major / Minor filters with
  global counts, a live "Showing X of Y open" line, selected state and a tap-again reset. Zero-count filters are
  disabled, and empty states cover both no findings and a filtered severity with a short action. Pure
  `countDeficiencies` and `filterDeficiencies` in `src/domain/inspection.ts` are covered by tests.
- Market comparison (from `DESIGN.md`): paper forms and clipboard notes have no triage view, while per-seat
  enterprise inspection suites bury findings in reports. FlareCheck derives one worst-first list from the walk,
  and now isolates critical or major findings in one tap without losing the global count.

## Run

```sh
npm run ios -w @foundry/flarecheck      # native build
npm test -w @foundry/flarecheck         # domain + palette contrast (node --test)
npm run typecheck -w @foundry/flarecheck
npm exec eslint apps/flarecheck
```

## Release status

Engineering candidate only. See `QA.md` and `STORE-LISTING-DRAFT.md`. Not device-tested; PNG icons are generated
from `assets/*.svg` later. Competitor captures, physical-device QA, measured performance budgets, independent
review and explicit human authorization are still required (`docs/RELEASE.md`).
