# AmpBench

Auditable electrical calculations for electricians and apprentices. Pick a calculator, enter values, and read the
formula, the substituted values and the rounding step for every result, then save the calculation to a named job
sheet and share it as text or CSV.

- **Ohm's law and power:** enter any two of V, I, R, P; the other two are worked out.
- **Voltage drop:** single-phase (VD = 2·K·I·L ÷ CM) or three-phase (√3·K·I·L ÷ CM), copper or aluminium with an
  editable K constant, by AWG/kcmil size or circular mils, feet or metres, with an optional limit the user sets.
- **Circular mils / AWG:** d = 0.005 in × 92^((36 − n) ÷ 39) and CM = (1000·d)² for 4/0 to 40 AWG; kcmil sizes 250 to
  1000 entered directly. Labelled as the geometric (ASTM B258) definition; no tables are stored.
- **Job sheets:** saved calculations keep their inputs, results and formula text. CSV export is formula-injection safe.
  Backup and restore validate the whole file before any write.

## Recent UX improvement (2026-12-16)

- **Job sheets** now has search across sheet name, note and saved calculation title or calculator type, a live
  "Showing X of Y sheets" count, Recent / Name A–Z sort toggle, a No matching sheets state with Clear search, and
  icon-marked actions. The **Save to a job sheet** modal reuses the same search over existing target sheets.
- Pure `filterSheets` in `src/domain/sheets.ts` covers search and sorting with Node tests.
- Market comparison (from `DESIGN.md`): ad-filled calculator apps stop at the answer and code-book apps offer no job
  context; AmpBench keeps the worked calculation with the job. Search and sorting makes those records useful at the
  200-sheet dataset without adding accounts or a backend.

## Scope

AmpBench does arithmetic on the values the user enters. It is not a code reference or a compliance tool and does
not say whether an installation is acceptable. There is no ampacity, conduit fill or box fill calculator because
those need licensed code tables. K = 12.9 (copper) and 21.2 (aluminium) are editable starting values near 75 °C.

## Status and pricing

Engineering candidate (see `docs/RELEASE.md` for the remaining gates). It launches **free**, with no purchases, per
the free-first policy in `AGENTS.md`. The cohort's target price of $29.99 per month
(`docs/research/2026-12-05-pro-vertical-cohort.md`) is an **unvalidated hypothesis** for a human to revisit after a
few months of store analytics.

## Run and test

```sh
npm start -w @foundry/ampbench          # Expo dev server
npm run typecheck -w @foundry/ampbench
npm test -w @foundry/ampbench           # domain formulas, CSV, backup, palette contrast
npm exec --no-install eslint apps/ampbench
```

`src/domain/` is pure TypeScript (no React Native or Expo imports) so the tests run in Node with
`--experimental-strip-types`. Icons are `assets/icon.svg` and `assets/icon-adaptive-foreground.svg`; the PNGs
referenced by `app.json` are generated from them.
