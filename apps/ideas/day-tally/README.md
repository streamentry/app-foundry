# Schengen Trip Log: DayTally

**Rank 16/20 · Speculative · 116 · unpublished research MVP.**

Passport-free trip timeline; single-trip arithmetic only.

## Run

```sh
npm ci
npm run idea:start -- day-tally
```

## Current scope

Calculate inclusive days for one recorded trip and keep stay history. Shared offline Idea Lab renderer: typed inputs, local CRUD, calculator workflow, CSV and confirmation-gated JSON export/restore. Individual trip days only, not visa eligibility. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Traveler nickname; Entry date; Exit date; Destination; Notes (no passport numbers).

## Market and experiment

**Target:** Frequent Schengen travelers and second-home couples.

Eligible recurring audience unknown; competitors have family planners. [Official EU calculator](https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/border-crossing/short-stay-visa-calculator_en).

**Competition:** [Schengen Calculator](https://apps.apple.com/vn/app/schengen-calculator-90-days/id6838074223), [Schengen 90-180](https://apps.apple.com/vn/app/schengen-calculator-90-180/id6758725983), [Visa Tracker](https://apps.apple.com/us/app/schengen-visa-tracker/id6758756990).

**Recurring value, GTM and counterargument:** Travel planning; nomad/second-home groups and SEO. Risk: churn, competition, legal nuance.

**Test:** 100 travelers with ≥3 Schengen trips/year; ≥10% annual payments; stop <10%.

**Release gaps:** Rolling 180-day union, future plans, exceptions, official validation. NOT a visa eligibility calculator. Overlap TripDocket.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
