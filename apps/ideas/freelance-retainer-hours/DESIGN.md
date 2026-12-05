# Hours Left — design brief (prototype, incomplete)

> Status: research prototype. This file was started during the icon-led UI pass and only records decisions already in the code. Audience research, numeric performance budgets, competitor comparison and the full brief sections required by `AGENTS.md` are **not yet written**. The app is not release-ready.

## Current direction (as built, unvalidated)

- Job: a freelancer sees prepaid retainer hours left before promising more work. The large balance strip (remaining or overage, plus a progress bar) is the screen's anchor.
- Monospaced figures for durations; indigo primary on a warm off-white canvas, with a matching night palette (contrast checked in `tests/domain.test.mjs`).
- Honesty: credits are user-entered, never "client approved"; statements are not invoices, payroll or legal records.

## Icons

- Platform symbols only, via `@foundry/icons` (SF Symbols on iOS, Material Symbols on Android). No text glyphs (`+`, `←`, `›`) as icons.
- Domain anchors: `timer` (logged work, balance, Retainers tab), `addCircle` (added prepaid hours), `clock` (hours and minutes, empty states), `calendar` (periods), `person` / `business` (client and project), `history` (work ledger, legacy import), `privacy` (data page).
- Actions: icon + 1–3 word verb label (`Log work`, `Add hours`, `Share statement`, `Export CSV`, `Export JSON`, `Restore`, `Replace records`); the full meaning stays in `accessibilityLabel`. Back is `chevronLeft` + short destination. Row edit and remove are icon-only 48pt `IconAction` controls with spoken labels.
- Status is never colour alone: each period status has a symbol and a word (`timer` In progress, `soon` Almost used, `overdue` Over allowance, `calendar` Not started, `done` Period ended, `box` Archived). Over-allowance balances add `warning` + "Over the prepaid allowance".
- Empty states: a symbol in a tinted circle (`Badge`), one line, and the primary action.
- Colour roles: icons use `primary` for actions, `onSoft` on tinted surfaces, `muted` in fields, `danger` for destructive actions and alarms. Semibold in buttons, regular for decoration.
- Registry additions wanted: none required.
