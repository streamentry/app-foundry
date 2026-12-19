# Septic & Well Log: Acrefolio

**Rank 1/20 · Strong · 101 · unpublished research MVP.**

Property systems passport; land-survey notebook and dated service cards.

## Run

```sh
npm ci
npm run idea:start -- acre-folio
```

## Current scope

Record systems, service dates, contractors and maintenance history. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: System or location; Next due date; System type; Last service date; Contractor; Cost (your currency); Manual or service reference.

## Market and experiment

**Target:** Rural homeowners with private utility systems.

EPA: >23m US households use private wells and >1 in 5 use septic/decentralized systems (overlap). 10–20m illustrative reachable households implies 0.05–0.10% for 10k payers. [Wells](https://www.epa.gov/privatewells) · [Septic](https://www.epa.gov/septic/about-septic-systems).

**Competition:** [Rural Home](https://apps.apple.com/vn/app/rural-home-systems-tracker/id6782223468), [PumpRemind](https://apps.apple.com/us/app/pumpremind/id6774914149), [SepticCue](https://apps.apple.com/us/app/septiccue-septic-care/id6792508923), [WellKept](https://apps.apple.com/vn/app/wellkept-well-water-tracker/id6792701568).

**Recurring value, GTM and counterargument:** Multi-system history; septic/well contractors, rural owner communities, maintenance-calendar SEO. Risk: multi-year intervals and free Calendar.

**Test:** 100 qualified owners through five communities/contractors; concierge calendar; ≥10% start, ≥20% of completers email, ≥5 paid $19.99 annual preorders/100. Stop <2 after 200.

**Release gaps:** Verified system templates, notification scheduling, receipts, PDF handoff. No water safety advice. Overlap septic-maintenance, WattRota.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
