# Shelfdue — shelf expiry tracker

A free, offline date-check log for a small grocery, corner shop, deli or farm shop. Each batch on the shelf is logged with the date on its pack and a count; the app lists each morning, shelf by shelf, what to mark down and what to pull, and keeps what dates cost each month.

- **Status:** building. Not released, not submitted, never run on a simulator or device. Demand not validated. See `BRIEF.md`, `DESIGN.md`, `QA.md` and `publishing_status.json`.
- **Identifier:** `app.runlumi.tiniapps.shelfdue`. The name is a working name, not cleared.

## Code

| Path                         | What it holds                                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/`                | Pure logic: dates and the four-digit date reader, shop rules, the walk, losses, money, CSV, backup, storage ledger, settings, notes. Tested in `tests/` |
| `src/store.ts`, `src/act.ts` | Saved data (one key per month of batches in the app's SQLite key-value store) and the one way to change it                                              |
| `src/services/`              | Local notifications and file sharing                                                                                                                    |
| `src/ui/`, `app/`            | Components and screens                                                                                                                                  |

## Run

From this folder: the `test` script runs the domain tests with Node; `typecheck` checks types; `ios` and `android` build and start a development build. A build made with `EXPO_PUBLIC_DEMO_SEED=1` shows sample data for screenshots and saves nothing.

## Not claimed

Shelfdue is the shop's own notebook. It is not a food-safety, HACCP or stock-control system, and it does not decide whether food is safe to sell. Dates are what the user typed from the pack.
