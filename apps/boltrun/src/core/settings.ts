import type { Ruler } from './grain.ts';
import { isCurrency, type Currency } from './money.ts';
import type { Kind } from './nudge.ts';

export type Settings = {
  /** For new jobs. A job keeps the ruler it was begun with until somebody changes it there. */
  readonly ruler: Ruler;
  readonly currency: Currency;
  readonly nudges: Readonly<Record<Kind, boolean>>;
  /** Hour of the day for nudges. Null: around the time the app is usually opened. */
  readonly hour: number | null;
};
export const FIRST_HOUR = 8;
export const LAST_HOUR = 20;
export const DEFAULT_SETTINGS: Settings = Object.freeze({
  ruler: 'inch',
  currency: 'USD',
  nudges: Object.freeze({ order: true, cut: true, measure: true }),
  hour: null,
});

export function readSettings(v: unknown): Settings | null {
  if (typeof v !== 'object' || v === null) return null;
  const { ruler, currency, nudges, hour } = v as Record<string, unknown>;
  if ((ruler !== 'inch' && ruler !== 'metric') || !isCurrency(currency)) return null;
  if (typeof nudges !== 'object' || nudges === null) return null;
  const { order, cut, measure } = nudges as Record<string, unknown>;
  if (typeof order !== 'boolean' || typeof cut !== 'boolean' || typeof measure !== 'boolean')
    return null;
  const inHours = Number.isInteger(hour) && Number(hour) >= FIRST_HOUR && Number(hour) <= LAST_HOUR;
  if (hour !== null && !inHours) return null;
  return {
    ruler,
    currency,
    nudges: { order, cut, measure },
    hour: hour === null ? null : Number(hour),
  };
}
