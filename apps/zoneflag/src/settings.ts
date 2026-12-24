import type { System } from './yard/tape.ts';

export const NUDGE_KINDS = ['trouble', 'season', 'unwalked', 'bare'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];
/** Nudges come between these full hours, on the clock of the phone. */
export const FIRST_HOUR = 8;
export const LAST_HOUR = 20;

export type Settings = {
  readonly system: System;
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  readonly hour: number;
};
export const DEFAULT_SETTINGS: Settings = {
  system: 'feet',
  nudges: { trouble: true, season: true, unwalked: true, bare: true },
  hour: 10,
};

const fields = (value: unknown, names: readonly string[]): Record<string, unknown> | null => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const given = Object.keys(value);
  return given.length === names.length && names.every((n) => given.includes(n))
    ? { ...value }
    : null;
};

/** The settings in `value`, or null when any of them is missing, unknown or out of range. */
export function checkSettings(value: unknown): Settings | null {
  const all = fields(value, ['system', 'nudges', 'hour']);
  const on = fields(all?.nudges, NUDGE_KINDS);
  if (all === null || on === null) return null;
  const { system, hour } = all;
  const { trouble, season, unwalked, bare } = on;
  if (system !== 'feet' && system !== 'meters') return null;
  if (typeof hour !== 'number' || !Number.isInteger(hour)) return null;
  if (hour < FIRST_HOUR || hour > LAST_HOUR) return null;
  if (
    typeof trouble !== 'boolean' ||
    typeof season !== 'boolean' ||
    typeof unwalked !== 'boolean' ||
    typeof bare !== 'boolean'
  )
    return null;
  return { system, hour, nudges: { trouble, season, unwalked, bare } };
}
