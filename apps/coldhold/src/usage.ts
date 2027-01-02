/**
 * What ColdHold counts, so that a first visit can be followed: a first unit, a first reading, a finished round, a log
 * shared and reminders turned on. Constant names only, never anything about a kitchen (docs/TELEMETRY.md).
 */
export const APP_EVENTS = ['feature_used'] as const;
export const FEATURES = ['unit_added', 'reading_saved', 'round_done', 'log_shared', 'reminders_on'] as const;
export type Feature = (typeof FEATURES)[number];
