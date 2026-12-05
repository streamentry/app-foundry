# Pro vertical cohort (2026-12-05)

Ten offline field tools for individual tradespeople and owners. The hypothesis behind them is that a professional
who documents expensive, recurring work will pay $29.99 to $49.99 a month for a tool that saves real time. That price is
**unvalidated**. App Store listings show list prices, not subscriber counts or revenue, so an advertised high price
is not evidence that anyone buys it.

Under the free-first policy (`AGENTS.md`, from 2026-12-05) every app in this cohort **launches free**: no billing
library, no Pro gate, no paywall and no subscription copy. The target price below is the hypothesis a human may test
after a few months of store analytics.

| Rank | App id | Draft name | Job | Customer | Target price (hypothesis) |
| --- | --- | --- | --- | --- | --- |
| 1 | `flarecheck` | FlareCheck | Fire safety inspection checklist and deficiency report | Fire inspectors, fire-protection techs | $49.99/mo |
| 2 | `coilnote` | CoilNote | HVAC service readings with superheat, subcooling and split checks | HVAC technicians | $39.99/mo |
| 3 | `pitchsquare` | PitchSquare | Roof plane measurement to squares, waste and a priced estimate | Roofing contractors | $49.99/mo |
| 4 | `drytrace` | DryTrace | Water-damage moisture map and daily drying log | Restoration contractors | $49.99/mo |
| 5 | `ampbench` | AmpBench | Auditable electrical calculations (Ohm's law, power, voltage drop) | Electricians | $29.99/mo |
| 6 | `beadmark` | BeadMark | Weld visual inspection log and welder process continuity | Welding inspectors, QC | $39.99/mo |
| 7 | `taillog` | TailLog | Aircraft maintenance items due by hours and calendar | Aircraft owners | $39.99/mo |
| 8 | `changeslip` | ChangeSlip | Numbered change orders and the revised contract sum | Contractors | $49.99/mo |
| 9 | `coldhold` | ColdHold | Commercial kitchen temperature checks and corrective actions | Restaurant operators | $29.99/mo |
| 10 | `hoistlog` | HoistLog | Elevator unit tasks due and visit findings | Elevator technicians | $49.99/mo |

Names are internal drafts. Originality, trademark and App Store name availability need human clearance before
release.

## Domain truth and claims (all ten apps)

- The apps record what the user enters and do arithmetic on it. They are **not** code-compliance, certification,
  airworthiness, food-safety or legal tools, and they never claim to be.
- Do not embed copyrighted code text or licensed tables (NFPA, NEC ampacity or conduit tables, ASME/AWS acceptance
  criteria, IICRC standards, FAA/EASA wording, local food codes, ASME A17). Checklists ship as short, generic, editable
  starter headings that the user owns. Thresholds and intervals are user-set values. Where a default is offered, it is
  labelled as an editable starting point, not as the rule.
- Calculations use published physics or geometry only. Each one shows its formula and the substituted values, so the
  user can audit the result. Rounding is explicit.
- Money uses integer minor units (cents). Temperatures, hours and readings use integer tenths. Never use floats for
  stored quantities.
- Approval in ChangeSlip is a **record** (name, date, method) that the user enters. It is not an electronic signature.

## Shared engineering contract

Copy the structure of `apps/certoak` but **remove all billing**: no `@foundry/pro-access`, no `expo-iap`, no `pro.tsx`
and no Pro/paywall/subscription strings.

- Expo SDK 58 + expo-router, New Architecture, strict TypeScript, no `any`.
- `src/domain/*.ts`: pure, immutable domain logic and validation. It must be importable by Node tests via
  `--experimental-strip-types`, so it may not import React Native or Expo, and imports use explicit `.ts` extensions
  only where a test needs them (follow certoak).
- `src/data/repository.ts`: expo-sqlite with WAL, foreign keys, `PRAGMA user_version`, parameterized statements only.
- `src/services/files.ts`: user-initiated CSV export (formula-injection safe: prefix `= + - @ \t \r` cells with `'`),
  JSON backup, and restore with **whole-file validation** before any write, a size cap and user confirmation.
- `src/services/report.ts` (apps with `expo-print`): HTML report → PDF → share sheet. Escape every interpolated string.
- `src/services/reminders.ts` (apps with `expo-notifications`): local notifications only, permission requested when
  the user turns a reminder on, and the app keeps working if it is denied.
- `src/ui/palette.ts` + `tests/palette.test.mjs`: semantic light and dark palettes, with every text/background pair
  at ≥ 4.5:1 checked by a unit test.
- Lists that grow with use use `@shopify/flash-list`. Native stack navigation, modal sheets for forms, OS date picker,
  `Alert` for destructive confirmations, `expo-haptics` on selection changes and successful saves only.
- 44pt/48dp targets, `accessibilityLabel`/`accessibilityRole` on controls, status always written in words (never
  colour alone), Dynamic Type allowed (no `allowFontScaling={false}`), RTL-safe layouts (`start`/`end`).
- Settings: export CSV, backup, restore, delete all data (confirmed twice), privacy and support links, and a short
  plain-language scope disclaimer.
- No network requests, analytics, accounts or tracking.

Each app owns `DESIGN.md`, `README.md`, `QA.md` and `STORE-LISTING-DRAFT.md`, plus `store.config.js` that uses the
shared metadata helper in free mode, privacy and support pages under `site/src/pages/<id>/`, and original icons in
`assets/`.

## Release status

These are engineering candidates, not release candidates. `docs/RELEASE.md` still requires signed builds, physical
device QA, measured performance budgets, independent review, store records (App Store Connect app, EAS project) and
explicit human authorization of the exact build numbers before any submission.
