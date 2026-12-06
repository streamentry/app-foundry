# Opportunity scoring — iOS App Foundry (2026-12-06)

Source: pasted strategy analysis. Scores are strategic judgments, **unvalidated hypotheses**, not measured demand.
Goal: profitable acquisition, retention and scale to $10K–$100K MRR without a large team. Distribution carries the
highest weight on purpose.

## Rubric (100 points)

| Criterion | Weight |
| --- | --- |
| Willingness to pay | 15% |
| Pain and frequency | 10% |
| Retention potential | 15% |
| Distribution and CAC | 20% |
| Native iOS advantage | 10% |
| Competitive wedge | 10% |
| MVP feasibility | 10% |
| Operational independence | 10% |

Each criterion scores 1–5. Weighted score = Σ (score ÷ 5 × weight).

## Ranking (WTP / Pain / Ret / Dist / iOS / Wedge / MVP / Ops = Score)

| Rank | Idea | Scores | Score |
| --- | --- | --- | --- |
| 1 | Painter quoting | 4/4/4/4/5/4/5/5 | 86 |
| 2 | WrenchProof (mobile mechanics) | 5/5/4/3/5/4/3/3 | 79 |
| 3 | Commercial cleaning proof | 3/4/5/3/5/4/4/4 | 78 |
| 4 | TradeScope (contractor estimating) | 4/4/4/4/5/3/3/4 | 78 |
| 5 | Water damage documentation | 4/5/5/2/5/4/3/3 | 75 |
| 6 | AI home inspection | 5/5/5/2/5/2/3/3 | 74 |
| 7 | Reseller OS | 4/5/4/4/5/3/2/1 | 72 |
| 8 | StayProof (rental damage proof) | 3/3/3/4/5/3/3/2 | 66 |
| 9 | Real estate CRM | 5/4/5/2/4/1/2/3 | 66 |

Ranks 10–16 (vet scribe, AI receptionist, exam prep, GLP-1, golf AI, medical and dental scribes) are rejected for
this strategy. Differences of 1–3 points are not meaningful.

## Unit economics (identical assumptions: 16% store fee, 15% monthly churn, monthly only)

| Idea | Price/mo | Customers for $10K gross MRR |
| --- | --- | --- |
| Painter quoting | $39 | 257 |
| WrenchProof | $44.99 | 223 |
| Cleaning proof | $49 | 205 |
| TradeScope | $39.99 | 251 |
| Water damage | $79 | 127 |

## Hard gates (these override the score)

Real customers pay >$30/mo; ≥3 paying of 20 qualified prospects; first useful deliverable in 10 minutes; payback
≤90 days; first renewal ≥70%; day-90 cohort ≥55%; LTV/CAC ≥3× before scaling; no critical dependency on
unauthorized APIs; core value demonstrable in 30 days. Do not pick a winner from clicks or waitlists, only payments.

## Mapping to the Foundry (decision for focus)

The repo's contract is free-first, offline, no AI, no accounts (AGENTS.md). Pricing above is the hypothesis for a
later subscription decision, not a launch feature.

| Idea | Foundry status | Action |
| --- | --- | --- |
| Painter quoting | no app | **Build: PaintBid** |
| WrenchProof | LiftSheet (graded inspection + estimate + decision) | Covered; no new app. Revisit VIN scan and photos after device QA. |
| Commercial cleaning proof | `cleaning-schedule` is a household prototype only | **Build: SweepProof** |
| TradeScope | CabQuote (quote/invoice) and BidWalk (room bids) | Covered; expansion = more trade variants of the same engine. |
| Water damage documentation | DryTrace | Covered. |
| AI home inspection, receptionist, scribes | violate no-AI/offline contract or need regulation | Not built. |

Focus decision: build the two uncovered top-ranked ideas, PaintBid and SweepProof, as free offline apps. Nothing is
published without human authorization and sign-off on exact builds.
