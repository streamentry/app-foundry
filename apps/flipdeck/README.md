# Flipdeck — offline flashcards

Store product (ASO cohort rank 3). Free, offline, no account. Design: [DESIGN.md](DESIGN.md). QA: [QA-checklist.md](QA-checklist.md).

- Domain (`src/domain.ts`): SM-2-style scheduling in whole days, daily new-card limit, bulk paste parser, streak, safe parsing of saved data. Tested in `tests/domain.test.mjs`.
- Usage statistics: `@foundry/telemetry` sends anonymous usage statistics (app opens, session length) to our own server, on until turned off in the Settings switch. Decks and cards never leave the device.
- Storage: `expo-sqlite/kv-store`, keys `flipdeck.decks.v1`, `flipdeck.settings.v1`, `flipdeck.days.v1`.
- Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1`; launch with `-FlipdeckDemo on` and `-FlipdeckDemoRoute deck|study|card|settings`.

Release gates (physical device QA, independent review, rubric scores) are tracked in QA-checklist.md and are not passed by this README.
