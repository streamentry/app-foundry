# Folio — design brief (prototype, incomplete)

> Status: research prototype. This file was started during the icon-led UI pass and only records decisions already in the code. Audience research, numeric performance budgets, competitor comparison and the full brief sections required by `AGENTS.md` are **not yet written**. The app is not release-ready.

## Current direction (as built, unvalidated)

- Job: know which invoice reference numbers were reserved, issued or voided, one series at a time. The anchor is the rust-coloured reference stamp with the next number in monospace.
- Paper and receipt surfaces (warm off-white, dashed rules, near-square stamp corners), with a matching dark palette (contrast checked in `tests/domain.test.mjs`).
- Honesty: not an invoice issuing system, not tamper-proof, not synchronised, not legal evidence; gaps are "unaccounted here", never assumed missing or void.

## Icons

- Platform symbols only, via `@foundry/icons`. No text glyphs (`+`, `←`, `→`, `›`, `№` used as a control) as icons. The `№` brand tile is brand art, not a control.
- Domain anchors: `number` (series, next reference, Numbering books tab), `receipt` (recording an existing reference), `history` (event timeline, reference history, row event count), `chart` (number audit), `tag` (prefix), `document` (series name), `privacy` (data page and boundaries).
- Reference status chips pair symbol + word: `pin` Reserved, `done` Issued, `close` Void. The filter chips reuse the same symbols, with `list` for All.
- Actions: icon + 1–3 word verb label (`New series`, `Reserve next`, `Record existing`, `Mark issued`, `Void number`, `Confirm void`, `Export CSV`, `Export JSON`, `Restore`, `Replace all`); the full meaning stays in `accessibilityLabel` (for example "Confirm void, number is never reused"). Back is `chevronLeft` + short destination.
- Empty states: a symbol in a tinted circle (`Mark`), one line, and the primary action.
- Colour roles: `accent` for actions and row disclosure, `onSoft` on tinted surfaces, `sub` in fields and eyebrows, `danger` for void and unaccounted warnings.
- Registry additions wanted: a dedicated `void` symbol (for example a slashed circle) to replace `close` for voided references.
