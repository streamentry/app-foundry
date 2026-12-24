# Hatchpar

A free, offline prep list for food trucks and market stalls. It learns how much each item sells per 100 customers at each pitch, and corrects for the days an item ran out.

- **Status:** building. Not released, not submitted. Demand not validated. See `BRIEF.md`, `QA.md` and `publishing_status.json`.
- **Identifier:** `app.runlumi.tiniapps.hatchpar`

## Code

| Path | What it holds |
|---|---|
| `src/domain/` | Pure logic: amounts, dates, demand, plans, closing a day, backup, CSV, nudges. Tested in `tests/` |
| `src/store.ts` | Saved data: one key per item, pitch and day in the app's SQLite key-value store |
| `src/services/` | Notifications and file sharing |
| `src/ui/`, `app/` | Components and screens |

## Commands

```sh
npm test -w @foundry/hatchpar
npm run typecheck -w @foundry/hatchpar
npm run bundle -w @foundry/hatchpar
```

`EXPO_PUBLIC_DEMO_SEED=1` builds with sample data and saves nothing. Never use it for a store build.

## Rules to keep

- Used is not wanted. A sold-out item is scaled up by the share of the service it lasted, at most four times, and the screen says it is an estimate.
- Nothing about a finished day is assumed: every item on board needs an answer.
- Leftovers carry over only if the owner kept them and only within the limit the owner set. The app never says food is safe.
- Amounts are whole thousandths. Text with two readings (`1,250`) is refused.
- Validate a whole backup before replacing anything. Keep unreadable records on disk and tell the owner.
