import { isRecord, isUnit, readMoneyStyle } from './check.ts';
import { MOST_MARGIN, type Method } from './costs.ts';
import type { NudgeKind } from './nudges.ts';
import type { Money, Unit } from './types.ts';

export type Settings = {
  /** For new tests. A test keeps the unit and currency it was begun with. */
  readonly unit: Unit;
  readonly money: Money;
  readonly method: Method;
  /** Margin the owner wants, in tenths of a percent. */
  readonly target: number;
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  /** Hour for a nudge. Null follows the hour the app is usually opened. */
  readonly nudgeHour: number | null;
  /** After so many weeks a test counts as old. */
  readonly staleWeeks: number;
};

/** Quiet from 21:00 to 8:00: a nudge may start in the hours 8 to 20. */
export const HOURS = { first: 8, last: 20 } as const;
export const WEEKS = { least: 4, most: 52 } as const;

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  unit: 'kg',
  money: Object.freeze({ symbol: '$', decimals: 2 }),
  method: 'weight',
  target: 300,
  nudges: Object.freeze({ open: true, stale: true, under: true }),
  nudgeHour: null,
  staleWeeks: 8,
});

const within = (v: unknown, least: number, most: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= least && v <= most;

/** Settings from a file or from the phone: all of them right, or null. */
export function readSettings(v: unknown): Settings | null {
  if (!isRecord(v) || !isRecord(v.nudges)) return null;
  const { unit, method, target, nudgeHour, staleWeeks } = v;
  const { open, stale, under } = v.nudges;
  const money = readMoneyStyle(v.money);
  if (!isUnit(unit) || money === null || (method !== 'weight' && method !== 'value')) return null;
  if (!within(target, 0, MOST_MARGIN) || !within(staleWeeks, WEEKS.least, WEEKS.most)) return null;
  if (typeof open !== 'boolean' || typeof stale !== 'boolean' || typeof under !== 'boolean')
    return null;
  if (nudgeHour !== null && !within(nudgeHour, HOURS.first, HOURS.last)) return null;
  return { unit, money, method, target, nudges: { open, stale, under }, nudgeHour, staleWeeks };
}

const cents = (symbol: string): Money => ({ symbol, decimals: 2 });
const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
const MONEY: Readonly<Record<string, Money>> = {
  ...Object.fromEntries(EURO.map((region) => [region, cents('€')])),
  GB: cents('£'),
  JP: { symbol: '¥', decimals: 0 },
  KR: { symbol: '₩', decimals: 0 },
  VN: { symbol: '₫', decimals: 0 },
  IN: cents('₹'),
};

/** Before the owner has chosen anything, a guess from the region of the phone. */
export function firstSettings(localeTag: string | undefined): Settings {
  const region = /[-_]([A-Z]{2})(?![A-Za-z])/.exec(localeTag ?? '')?.[1] ?? '';
  return {
    ...DEFAULT_SETTINGS,
    unit: region === 'US' ? 'lb' : 'kg',
    money: MONEY[region] ?? DEFAULT_SETTINGS.money,
  };
}
