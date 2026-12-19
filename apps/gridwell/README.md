# Gridwell — Sudoku Offline

Free, offline sudoku for iOS and Android (Tini Apps). Promoted from research idea #121 (`apps/ideas/offline-sudoku`).

- Seeded generator: full grid, then cells removed only while exactly one solution remains (backtracking solver).
  Easy 40, Medium 33, Hard 28, Expert ~24 givens. Daily puzzle from the local date.
- Notes, erase, 300-step undo, optional mistake marking, per-digit remaining counts, timer, best times.
- Saved locally with `expo-sqlite/kv-store`. No account, ads, tracking or permissions. Anonymous usage statistics (app opens, session length) go to our own server through `@foundry/telemetry`, on until turned off in Settings; puzzles and times stay on the device.

```sh
npm test -w @foundry/gridwell        # domain tests
npm run typecheck -w @foundry/gridwell
cd apps/gridwell && npx --no-install expo start
```

Store: [store.config.js](store.config.js) · design: [DESIGN.md](DESIGN.md) · QA: [QA-checklist.md](QA-checklist.md) ·
site: `site/src/pages/gridwell/`. Screenshot states: builds with `EXPO_PUBLIC_DEMO_SEED=1` accept
`tini-gridwell://?demo=mid|notes|solved|hard`.
