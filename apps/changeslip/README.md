# ChangeSlip: numbered change orders and the revised contract sum

Part of the pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`, rank 8). A standalone Tini Apps
product with its own design brief (`DESIGN.md`), data model and store identity.

**Job:** write each change to a job as a numbered change order (CO), track its status, record who approved it,
and keep the project's revised contract sum current.

**Who it is for (assumption, unobserved):** small general contractors and trades who agree extra or changed work on
site and lose money when it is not written down.

## Scope and disclaimer

ChangeSlip writes down what the user enters and adds it up in whole cents. It is **not** a legal, tax or accounting
tool. An approval is a **record** the user types in (approver name, date, method, note). It is not an electronic
signature and the app makes no claim about legal effect. It does not sync, does not send anything to a client by
itself, and does not check a contract's own rules for how changes must be agreed.

## Product decisions

- Identity: Tini Apps, bundle/package `app.runlumi.tiniapps.changeslip`.
- **Free first.** No billing library, no Pro gate, no paywall, no subscription copy (`AGENTS.md`, free-first policy).
  The cohort's target price of $49.99/month is an **unvalidated hypothesis** for a human to test after a few months
  of store analytics; it is not in the app or the store listing.
- Offline. No account, no third-party analytics, no notifications (so no permission prompts). The only network traffic is anonymous usage statistics (Settings switch, on by default; `docs/TELEMETRY.md`). Uses
  `expo-print` for PDFs.

## Rules the code enforces (`src/domain/`)

- **Numbers are never reused.** Each project has a `next_number` counter that only increases. Deleting a draft
  stores a tombstone (`deleted_numbers`) and the ledger shows "CO-004 deleted draft". Backups are rejected if a
  number is used twice or a counter would reuse one.
- **Status machine:** `draft -> sent -> approved | rejected`; any non-void CO `-> void` (reason required). Everything
  else is refused. Only drafts can be edited or deleted. Sent, approved, rejected and void slips are read-only
  (a deviation from the brief, which lists only approved/rejected/void as read-only: a slip the client already holds
  is not edited silently; corrections are a new CO). The repository re-checks every write against the stored row.
- **Money:** integer cents everywhere. Line total = round-half-up(quantity in hundredths x unit price in cents / 100)
  using BigInt. Tax is applied once to the subtotal in basis points, round-half-up. A credit is the same positive
  amount, negated, so it mirrors the charge exactly.
- **Revised contract sum** = original contract + sum of approved COs (signed). Pending exposure = draft + sent.
- A project's currency is fixed once it has COs, so totals never mix currencies.
- Backup parse validates the whole file (shapes, bounds, duplicate ids, foreign keys, status/record agreement,
  per-project number rules) before anything is written; restore is one transaction after user confirmation.
- CSV cells starting with `= + - @ tab CR` get a leading apostrophe; amounts are unsigned with a Direction column.
- PDF HTML escapes every interpolated string.

## Recent UX improvement (2026-12-16)

- Home now has **Search / Filtered** over project name, client, address and notes, with **All**, **Pending COs**
  (draft/sent exposure) and **Changed** (approved COs) chips, a live Showing X of Y count, Clear and a No matching
  projects state. Pure `filterProjects` in `src/domain/ledger.ts` is covered by tests.
- Market comparison (from `DESIGN.md`): construction suites make contract records searchable, while paper pads have
  no index; ChangeSlip stays lightweight and offline while surfacing the projects that still need a yes and letting
  the contractor find any project by client, name, address or note across the 150-project dataset.

## Run

```sh
npm run ios -w @foundry/changeslip       # native build
npm test -w @foundry/changeslip          # domain + palette tests (Node, no device)
npm run typecheck -w @foundry/changeslip
npx eslint apps/changeslip
```

## Release status

Engineering candidate. Not device-tested, no PNG icons yet, no signed builds, no measured performance budgets. See
`QA.md`, `STORE-LISTING-DRAFT.md` and `docs/RELEASE.md`. Store submission needs explicit human authorization.
