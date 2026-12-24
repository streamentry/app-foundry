import type { NudgeKind } from './nudges.ts';

export type LengthUnit = 'metres' | 'yards';

export type Settings = {
  /** How lengths are shown and typed. They are always kept in metres. */
  readonly unit: LengthUnit;
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  /** Hour of the day for a nudge, 8 to 20. Null follows the hour the app is usually opened. */
  readonly nudgeHour: number | null;
};

export const FIRST_HOUR = 8;
/** The last hour a nudge may start in: quiet hours begin at 21:00. */
export const LAST_HOUR = 20;

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  unit: 'metres',
  nudges: Object.freeze({ short: true, held: true, oddment: true }),
  nudgeHour: null,
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Settings as saved, or null when any part of them is not usable. */
export function readSettings(v: unknown): Settings | null {
  if (!isRecord(v) || !isRecord(v.nudges)) return null;
  const { unit, nudgeHour } = v;
  const { short, held, oddment } = v.nudges;
  if (unit !== 'metres' && unit !== 'yards') return null;
  if (typeof short !== 'boolean' || typeof held !== 'boolean' || typeof oddment !== 'boolean')
    return null;
  const hour = nudgeHour === null || isNudgeHour(nudgeHour) ? nudgeHour : undefined;
  return hour === undefined ? null : { unit, nudges: { short, held, oddment }, nudgeHour: hour };
}

export const isNudgeHour = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= FIRST_HOUR && v <= LAST_HOUR;

const METRES_PER_YARD = 0.9144;

/** A length in metres as the owner reads it, in whole units. */
export const shownLength = (metres: number, unit: LengthUnit): number =>
  Math.round(unit === 'yards' ? metres / METRES_PER_YARD : metres);

/** Keeps a tenth of a metre, so that the yards somebody typed come back as they were. */
export const metresFrom = (typed: number, unit: LengthUnit): number =>
  unit === 'yards' ? Math.round(typed * METRES_PER_YARD * 10) / 10 : typed;
