# Chicken Egg Tracker: HenTally

**Rank 12/20 · Plausible · 112 · unpublished research MVP.**

Morning tally board; big count and future weekly egg strip.

## Run

```sh
npm ci
npm run idea:start -- hen-tally
```

## Current scope

Record daily egg counts and optional expense notes. Shared offline Idea Lab renderer: typed inputs, local CRUD, ledger workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Flock name; Collection date; Eggs collected; Feed / supplies cost (optional); Flock notes.

## Market and experiment

**Target:** Backyard chicken and hobby flock keepers.

Reliable English-speaking backyard-chicken household denominator unavailable.

**Competition:** [EggBasket](https://apps.apple.com/vn/app/eggbasket-chicken-egg-tracker/id6795516977), [FlockFriend](https://apps.apple.com/us/app/flockfriend-backyard-chickens/id6745474579).

**Recurring value, GTM and counterargument:** Daily counts and feed economics; homestead groups and cost-per-dozen templates. Risk: free/lifetime options.

**Test:** 100 flock owners; ≥40% week-one retention and ≥7% paid intent; require actual payment to promote.

**Release gaps:** Per-flock aggregation, cost-per-egg, feed inventory and share cards. Overlap chicken-egg-tally.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
