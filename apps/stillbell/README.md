# Stillbell — meditation timer

Store product (ASO cohort rank 4). Free, offline, no account. Design: [DESIGN.md](DESIGN.md). QA: [QA-checklist.md](QA-checklist.md).

- Domain (`src/domain.ts`): a pure timer state machine (preparation, running, paused, done) driven by timestamps passed in, interval bell marks, history and stats, safe parsing of saved data. Tested in `tests/domain.test.mjs`.
- Storage: `expo-sqlite/kv-store`, keys `stillbell.settings.v1`, `stillbell.log.v1`.
- Bell: `assets/bell.wav`, an original synthesized tone, played with `expo-audio`; the screen stays on with `expo-keep-awake`.
- Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1`; launch with `-StillbellDemo on` and `-StillbellDemoRoute session|settings|history`.

Release gates (physical device QA, independent review, rubric scores) are tracked in QA-checklist.md and are not passed by this README.
