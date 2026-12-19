# School Calendar: BellInbox

**Rank 19/20 · Speculative · 119 · unpublished research MVP.**

Tomorrow-first family noticeboard, large check-off controls.

## Run

```sh
npm ci
npm run idea:start -- bell-inbox
```

## Current scope

Manually turn messages into dated action items. Shared offline Idea Lab renderer: typed inputs, local CRUD, checklist workflow, CSV and confirmation-gated JSON export/restore. Manual entry; no email or PDF extraction. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: School action or event; Due date; Child nickname; Type; Source reference; Details (avoid sensitive child data).

## Market and experiment

**Target:** Parents with recurring school admin.

Exact-job WTP and reachable audience not established.

**Competition:** School portals, Gmail, Calendar and AI assistants; named direct competitor audit incomplete.

**Recurring value, GTM and counterargument:** Recurring term-time school communications; parent groups and templates. Risk: privacy, extraction errors, strong substitutes.

**Test:** 20 families over four weeks; ≥50% weekly retention and ≥5 annual paid commitments; kill if forwarding drops after week two.

**Release gaps:** Email/PDF extraction, calendar sync, review confidence and sharing absent; no mailbox access. Overlap school-paperwork.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.
