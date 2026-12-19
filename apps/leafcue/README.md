# Leafcue — plant watering reminder

Store product (ASO cohort rank 2). Free, offline, no account. Design: [DESIGN.md](DESIGN.md). QA: [QA-checklist.md](QA-checklist.md).

- Domain (`src/domain.ts`): schedule maths, validation, watering and undo, reminder planning, safe parsing of saved data. Tested in `tests/domain.test.mjs`.
- Storage: `expo-sqlite/kv-store`, keys `leafcue.plants.v1` and `leafcue.settings.v1`. Plants may carry an optional `snoozedUntil` day (added in 1.0.1; older records load unchanged, and 1.0.0 ignores the field).
- Backup (`src/backup.ts`, `src/files.ts`): `{ app: 'leafcue', version: 1, exportedAt, plants }`, shared through the system share sheet and restored only after whole-file validation and a confirmation. Tested in `tests/backup.test.mjs`.
- Reminders: local notifications only (`expo-notifications`), permission requested when the user turns reminders on.
- Screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1` and launch with `-LeafcueDemo today|calm` and `-LeafcueDemoRoute plant|settings`.

Release gates (physical device QA, independent review, rubric scores) are tracked in QA-checklist.md and are not passed by this README.
