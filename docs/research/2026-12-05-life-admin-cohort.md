# Life-admin cohort (2026-12-05)

Seven offline record-keeping tools from ranks 3 and 5–10 of `docs/research/gemini-neon-2026-12-05.md` (ranks 1, 2 and 4 shipped as the trades cohort). That report is a model-generated market scan; its scores, prices and unit economics are **unvalidated hypotheses**.

Under the free-first policy (`AGENTS.md`) every app **launches free**: no billing library, Pro gate, paywall or subscription copy. Target prices below are hypotheses for a human to test after store analytics. Anything that needs a backend, an AI model, bank or telephony access, a second user, or licensed or fast-changing rule data is **not built**.

| Rank | App id | Draft name | Job (offline, single device) | Report's target price (hypothesis) |
| --- | --- | --- | --- | --- |
| 3 | `careledger` | CareLedger | Caregiver log: medical bills and EOBs with a status and appeal checklist, care expenses, tasks | $39/mo |
| 5 | `unitminute` | UnitMinute | Therapist session timer and the CMS 8-minute-rule unit calculator, plus a denial and appeal tracker | $59/mo |
| 6 | `borderbook` | BorderBook | Manual day counter per country and rule window, and a foreign-balance high-water tracker against user-entered thresholds | $34/mo |
| 7 | `labtrend` | LabTrend | Type in lab results and medication doses, see trends, export a one-page summary | $29/mo |
| 8 | `parentlog` | ParentLog | Co-parenting incident, exchange and expense log with a dated PDF export | $29/mo |
| 9 | `iepbinder` | IEPBinder | School meeting notes, incident log and a therapy reimbursement (superbill) tracker | $39/mo |
| 10 | `sololedger` | SoloLedger | Income and expense ledger with user-entered VAT/GST rate, quarter summary, open CSV export | $49/mo |

Names are internal drafts. Originality, trademark and App Store name availability need human clearance.

## Cut from the report, and why

- Elder bank monitoring, scam alerts (CareLedger): bank linking needs a backend and credentials. Sibling sharing needs accounts.
- OCR or PDF ingestion of lab reports and EOBs (LabTrend, CareLedger): needs ML or a service. The user types values.
- Ambient AI scribe, claim scrubbing against payer rules, denial-letter generation (UnitMinute): AI, and payer rules are proprietary and change. Only the published CMS 8-minute-rule arithmetic is kept, with the rule shown and no payer claims.
- Background location residency tracking and tax-treaty or form logic (BorderBook): background tracking is excluded by design; thresholds are **user-entered** because rules change. No form preparation, no PFIC advice.
- Two-party messaging, AI tone rewriting, notarised affidavits, "court-admissible" evidence (ParentLog): need accounts and a server. The app is a private single-device log, and edits are recorded as such. It is **not tamper-proof** and makes no admissibility claim.
- State-statute citations and automated claim submission (IEPBinder): legal content and insurer integration. The user records their own notes and claim status.
- WhatsApp or SMS bookkeeping, VAT/GST filing, ledger sync (SoloLedger): messaging and tax-authority integrations. Rates are user-entered and nothing is filed.

## Overlap with existing work

- BorderBook vs the draft **DayTally** in `docs/ideas/subscription-cohort.json`: DayTally counts single-trip inclusive days. BorderBook counts days across several jurisdictions and rule windows and adds a balance tracker. Resolve before release.
- CareLedger vs `medication-checklist` and `elderly-routine`: those are routine checklists. CareLedger is the paperwork ledger.
- ParentLog, IEPBinder and LabTrend are sensitive personal records. Same rules as above: no cloud, no analytics, strict backup validation, confirmation before delete.
- SoloLedger vs `acrefolio`/`certoak`: unrelated domains; the receipts and invoice-reference rules do not carry over.

## Domain truth and claims (all seven apps)

- Records and arithmetic only. **Not** medical, clinical, billing, legal, tax, accounting, immigration or care advice, and never described as such. No compliance claims (no "HIPAA compliant", "court admissible", "IRS" or "CMS approved").
- Health, child and family data stays on the device. Prefer minimal identifiers (initials, client code, first name) and say so. Privacy pages state exactly what is stored.
- Money is integer minor units. Minutes and counts are integers. Dates are ISO local dates. Percentages are integer basis points. Round half-up once per line where rounding applies.
- User-entered thresholds, rates and rules are labelled "you set this"; the app ships no default rate, threshold or rule table except the published 8-minute-rule arithmetic in UnitMinute, shown with its source name.
- Never overwrite or silently drop user records on import or restore. Validate the whole collection and reject malformed or oversized files.

## Shared engineering contract

Same as the trades cohort (`docs/research/2026-12-05-trades-cohort.md`) and `docs/research/2026-12-05-pro-vertical-cohort.md`: Expo SDK 58, expo-router, expo-sqlite, `@foundry/icons`, strict TypeScript, pure domain tests under Node, palette contrast tests, `npm run ui:copy`, per-app `DESIGN.md`, `QA-checklist.md`, README, STORE-LISTING-DRAFT, store config, site pages, icon SVG then PNG. Reference implementation: `apps/cabquote` and `apps/changeslip` (comma-decimal handling in `src/domain/decimalInput.ts`, now with the leading-zero fix).

## Release status

Engineering candidates only. `docs/RELEASE.md` still requires signed builds, physical-device QA, performance budgets, independent review, store records and explicit human authorization of exact build numbers. Health, family and tax apps also need a human review of every claim and privacy statement before any store submission.
