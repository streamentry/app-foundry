# Campsite Watch: CampWindow

**Rank 18/20 · Speculative · 118 · unpublished research MVP.**

Trip board with manual observations; no live data.

## Run

```sh
npm ci
npm run idea:start -- camp-window
```

## Current scope

Maintain a manual booking watchlist and next check dates. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Manual watchlist; no live availability or alerts. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Campground / site; Next manual check date; Desired arrival; Desired departure; Reservation website; Status; Last manually observed availability.

## Market and experiment

**Target:** Campers seeking sold-out campsites.

Reported competitor: $4.99/mo one alert, $9.99/mo unlimited. No reliable market denominator.

**Competition:** [Campsite Reservation Alert](https://apps.apple.com/vn/app/campsite-reservation-alert/id6788990076).

**Recurring value, GTM and counterargument:** Seasonal booking; campground SEO and lawful partnerships. Risk: polling/anti-bot costs, source restrictions and churn.

**Test:** Prove permitted stable API and sustainable costs; 100 qualified prospects, ≥5 real annual commitments; stop without legal data access.

**Release gaps:** Automatic monitoring, push alerts and source integrations absent; no scraping workaround. Manual watchlist only.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
