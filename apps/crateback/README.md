# Crateback: returnable crate tracker

A free, offline counting book for small wholesalers who deliver in their own crates. At each door the driver counts what went out and what came back; the app keeps the balance per customer, orders the round by who has held crates longest, and makes a statement of counts.

- **Status:** building. Not released, not submitted, never run on a simulator or device. Demand not validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.crateback`. The name is a working name, not cleared.

## Code

| Path                         | What it holds                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/`                | Pure logic: ledger, door slip, statement and periods, CSV, backup, storage parts, money, reminders and their memory, messages. Tested in `tests/` |
| `src/store.ts`, `src/act.ts` | The saved book (one SQLite file, one row per month of stops, written in one transaction) and the one way to change it                             |
| `src/slips.ts`               | Half-counted slips, kept in memory until booked, past midnight too                                                                                |
| `src/services/`              | Local notifications and file sharing                                                                                                              |
| `src/ui/`, `app/`            | Components and screens                                                                                                                            |

## Rules the code keeps

- A line is never deleted. A mistake is voided and stays in the docket, the CSV and the backup.
- A change is written first and shown after. If the phone refuses the write, nothing changes on screen.
- A saved book that cannot be read is never written over. It can be saved as a file and set aside, and then stays on the phone. Unreadable settings alone do not stop the app.
- Notes are private: they are in the CSV and the backup, never in a slip, a statement or a reminder.
- No reminder is scheduled before the owner has said yes.
- An over-return is asked about, never refused: the book may be behind.
- Values are reference figures in whole minor units. No payments, deposits or invoices.

## Usage statistics

One event, `feature_used`, with a constant feature name. `csv_exported` and `backup_saved` are counted when the share sheet closes, even if it was cancelled, and on Android so are `statement_shared` and `slip_shared`. They show that sharing was tried, not that something was sent.

## Run

From this folder: the `test` script runs the domain tests with Node, `typecheck` checks types, and `ios` and `android` build and start a development build. A build made with `EXPO_PUBLIC_DEMO_SEED=1` shows an invented round for screenshots; it reads, saves and schedules nothing.
