# Counter Close — design brief (prototype, incomplete)

> Status: research prototype. This file was started during the icon-led UI pass and only records decisions already in the code. Audience research, numeric performance budgets, competitor comparison and the full brief sections required by `AGENTS.md` are **not yet written**. The app is not release-ready.

## Current direction (as built, unvalidated)

- Job: count a cash drawer piece by piece, then compare with the POS expectation entered only after the count. The anchor is the large green "cash counted so far" figure.
- Receipt-style saved record with dashed dividers and monospaced money; deep green on paper, with a matching night palette (contrast checked in `tests/domain.test.mjs`).
- Honesty: a counting aid, not a certified point-of-sale or audit system; currencies are never mixed; cash count records are never uploaded automatically. Configured releases send anonymous usage statistics to count monthly active installs; turn them off in Settings.

## Icons

- Platform symbols only, via `@foundry/icons`. No text glyphs (`+`, `−`, `←`, `→`) as icons; denomination steppers use `decrement` / `increment`.
- Domain anchors: `money` (running total, banknotes and coins, other cash, Count cash tab, empty history), `receipt` (POS expectation, close record), `history` (Close history tab, legacy import), `note` (close note), `tag` (drawer), `privacy` (export and restore panel), `offline` (draft saved on device).
- Reconciliation status pairs symbol + word everywhere it appears: `done` Balanced, `warning` Over / Short, `info` No expectation.
- Actions: icon + 1–3 word verb label (`Review count`, `Start over`, `Save close`, `Save correction`, `Share CSV`, `Share backup`, `Restore`, `Replace history`, `Edit close`, `Delete record`, `Discard draft`); the full meaning stays in `accessibilityLabel`. Back is `chevronLeft` + "Back".
- Empty states: a symbol in a tinted circle (`Badge`), one line, and the primary action.
- Colour roles: `onBrand` on the primary and the hero figure, `onFocus` on tinted status panels, `sub` in fields and labels, `danger` for alerts.
- Registry additions wanted: a `coins` symbol, so the coins section stops sharing `money` with banknotes.
