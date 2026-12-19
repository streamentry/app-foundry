# Spendbook — expense tracker

Store product (ASO cohort rank 5). Free, offline, no account, no bank link. Design: [DESIGN.md](DESIGN.md). QA: [QA-checklist.md](QA-checklist.md).

- Domain (`src/domain.ts`): amounts are whole minor units (strict `parseAmount`, no floating point), nine currencies with their own decimals, month totals, category breakdown, budget states, day grouping, CSV export with formula-injection protection, and validation of saved data. Tested in `tests/domain.test.mjs`.
- Currency is locked once expenses exist, so saved amounts never change meaning.
- Also tested: recent repeats (`src/recent.ts`), month comparison (`src/compare.ts`), screen-reader messages (`src/announce.ts`) and undo restore order (`src/undo.ts`).
- Store listing: en-US in `store.config.js`, seven translated App Store listings in `store-locales.cjs` (the app UI is English; every listing says so).
- Storage: `expo-sqlite/kv-store`, keys `spendbook.expenses.v1`, `spendbook.settings.v1`. Unreadable saved data is ignored, not overwritten.
- Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1`; launch with `-SpendbookDemo on` and `-SpendbookDemoRoute add|settings`.

Release gates (physical device QA, independent review, rubric scores) are tracked in QA-checklist.md and are not passed by this README.
