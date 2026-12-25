import { NUDGE_KINDS, type NudgeKind } from './nudgeLines.ts';

export const CLOCKS = ['phone', '12', '24'] as const;
export type ClockStyle = (typeof CLOCKS)[number];
export type Settings = {
  readonly clock: ClockStyle;
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  /** Hour of the day for a nudge. Null: when the app is usually opened. */
  readonly hour: number | null;
};

/** A nudge comes between nine in the morning and eight in the evening. */
export const FIRST_HOUR = 9;
export const LAST_HOUR = 19;

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  clock: 'phone',
  nudges: Object.freeze({ lengths: true, over: true, after: true }),
  hour: null,
});

/** Settings as they were saved, or null when any part of them cannot be used. */
export function readSettings(v: unknown): Settings | null {
  if (typeof v !== 'object' || v === null) return null;
  const { clock, nudges, hour } = v as Record<string, unknown>;
  const style = CLOCKS.find((c) => c === clock);
  if (!style || typeof nudges !== 'object' || nudges === null) return null;
  const on = nudges as Record<string, unknown>;
  if (NUDGE_KINDS.some((k) => typeof on[k] !== 'boolean')) return null;
  const whole = typeof hour === 'number' && Number.isInteger(hour);
  if (hour !== null && !(whole && hour >= FIRST_HOUR && hour <= LAST_HOUR)) return null;
  return {
    clock: style,
    nudges: { lengths: on.lengths === true, over: on.over === true, after: on.after === true },
    hour: whole ? hour : null,
  };
}
