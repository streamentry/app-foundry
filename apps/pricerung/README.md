# Pricerung

A free, offline price book for people who buy by the case. It reads packs as invoices print them (`6/5 lb`), compares suppliers per usable unit, and rounds to whole cases for the amount needed.

- **Status:** building. Not released, not submitted. Demand not validated. See `BRIEF.md`, `QA.md` and `publishing_status.json`.
- **Identifier:** `app.runlumi.tiniapps.pricerung`

## Code

| Path | What it holds |
|---|---|
| `src/domain/` | Pure logic: packs, units, money, ranking, orders, backup, CSV, nudges. Tested in `tests/` |
| `src/store.ts` | Saved data: one key per item in the app's SQLite key-value store |
| `src/services/` | Notifications and file sharing |
| `src/ui/`, `app/` | Screens and components |

## Commands

```sh
npm test -w @foundry/pricerung
npm run typecheck -w @foundry/pricerung
npm run bundle -w @foundry/pricerung
```

`EXPO_PUBLIC_DEMO_SEED=1` builds with sample data and saves nothing. Never use it for a store build.

## Rules to keep

- Refuse a pack or price with two readings. Do not guess.
- Prices are whole minor units. Costs per unit are derived, never stored.
- Validate a whole backup before replacing anything.
- Keep unreadable items on disk and tell the owner.
