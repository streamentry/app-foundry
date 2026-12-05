# TailLog — Aircraft maintenance due by hours and calendar

Part of the pro vertical cohort (`docs/research/2026-12-05-pro-vertical-cohort.md`). A standalone Tini Apps
product with its own design and data model. Internal codename; name, trademark and store-name availability need
human clearance.

**Job:** for the selected aircraft, show the next items coming due, ranked by whichever limit comes first, hours or
date, from the owner's own intervals and current tach. Also keep the owner's personal record of work done.

**Customer (assumption):** owners of light aircraft who track maintenance themselves. Unvalidated until five
target users are observed.

## Scope and disclaimer

TailLog records what the owner enters and does arithmetic on it. It is **not** the official aircraft logbook,
not a regulatory tool, and never says whether an aircraft is legal to fly. It embeds no regulation text. The
five starter items are editable headings labelled "starter — confirm intervals with your mechanic and
regulations"; every interval and warning threshold is the owner's value. The certificate number on a logbook
entry is free text and is never checked.

## Launch and price

Free first, per `AGENTS.md` (from 2026-12-05): no billing library, no Pro gate, no paywall, no subscription copy.
The cohort hypothesis is that a professional might pay about **$39.99 a month** for this app. That price is
**unvalidated**: store list prices are not evidence of subscribers. A human decides after a few months of store
analytics whether to add a subscription, as its own change.

## Data model (`src/domain/`)

- **Aircraft**: tail number, make/model, serial, engine note, current tach in integer tenths, tach date, and the
  owner's "due soon" thresholds (default 10.0 hr and 30 days).
- **Item**: name, interval hours (tenths) and/or interval months, "end of calendar month" flag, last done date and
  tach, starter flag, notes.
- **Log entry**: date, tach, what was done, performed by, certificate number (text), items satisfied, parts/notes.
- **Tach reading**: every figure entered, marked reading or corrected reading, so a decrease is never silent.

Rules:

- Next hours = last-done tach + interval hours (exact tenths, no floats).
- Next date = last-done date + months, clamped to the target month; with end-of-month on, moved to that month's
  last day. 2026-01-31 + 1 month, end of month, is 2026-02-28. 2026-03-15 + 12 months, end of month, is
  2027-03-31. Leap years are covered by tests. All calendar maths is on `YYYY-MM-DD` keys in UTC, so time zones and
  daylight saving never move a date.
- Status per limit: OVERDUE when remaining is below zero, DUE SOON when remaining is at most the owner's threshold
  (inclusive), otherwise OK. Zero remaining (due today, 0.0 hr) is DUE SOON, not overdue. The binding limit is the
  worse status, then the smaller remaining/threshold ratio. Items with no interval or no last-done value read
  "NOT SET" and sort last.
- Logging maintenance resets each ticked item's last done to the entry date and tach, unless the item already shows a
  later date. An entry above the current tach also raises the tach.
- Tach: a reading below the last one is refused unless the owner confirms it as a corrected reading.
- Reminders: one local notification per calendar-based item on the day it enters DUE SOON (due date minus the days
  threshold), 09:00 local time, at most 48 pending. Permission is asked only when the owner turns reminders on.
- Backups validate the whole file (shape, bounds, unique ids and tail numbers, every foreign key, entry items on the
  same aircraft, version) before a confirmed transactional replace.

## Design

See `DESIGN.md` ("Remaining, not elapsed"): navy panel and runway white, system sans with tabular digits, a 48pt
tach figure, due rows with a status bar plus a word, a logbook with date | tach | entry columns.

## Run

```sh
npm run ios -w @foundry/taillog      # native build (Expo dev client)
npm test -w @foundry/taillog         # domain and palette tests
npm run typecheck -w @foundry/taillog
npm exec eslint apps/taillog
```

## Release status

An engineering candidate, not a release candidate. See `QA.md` and `STORE-LISTING-DRAFT.md`. `docs/RELEASE.md`
still requires signed builds, physical-device QA, measured performance budgets, independent review, store records
and explicit human authorization.
