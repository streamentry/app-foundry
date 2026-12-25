import { isCoin, type Coin } from './money.ts';

export const NUDGES = ['window', 'van', 'credit'] as const;
export type NudgeKind = (typeof NUDGES)[number];
export type Prefs = {
  readonly coin: Coin;
  /** A window that ends within so many days puts its money at risk. */
  readonly warnDays: number;
  /** So many days after a hand-over, a missing credit is worth a question. */
  readonly creditDays: number;
  /** Stands on statements. */
  readonly business: string;
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  /** The hour for nudges; null follows the hour at which the app is usually opened. */
  readonly hour: number | null;
};
export const USUAL: Prefs = {
  coin: { symbol: '$', places: 2 },
  warnDays: 7,
  creditDays: 14,
  business: '',
  nudges: { window: true, van: true, credit: true },
  hour: null,
};
export const BUSINESS_LONGEST = 60;
export const WARN_CHOICES = [3, 7, 14] as const;
export const CREDIT_CHOICES = [7, 14, 30] as const;
export const HOUR_CHOICES = [8, 12, 16, 19] as const;

const within = (v: unknown, low: number, high: number): v is number =>
  Number.isSafeInteger(v) && (v as number) >= low && (v as number) <= high;

/** Settings out of storage or a backup, or null when any part of them makes no sense. */
export function readPrefs(v: unknown): Prefs | null {
  if (typeof v !== 'object' || v === null) return null;
  const { coin, warnDays, creditDays, business, nudges, hour } = v as Record<string, unknown>;
  if (!isCoin(coin) || !within(warnDays, 1, 60) || !within(creditDays, 1, 120)) return null;
  if (typeof business !== 'string' || business.length > BUSINESS_LONGEST) return null;
  if (hour !== null && !within(hour, 0, 23)) return null;
  if (typeof nudges !== 'object' || nudges === null) return null;
  const { window, van, credit } = nudges as Record<string, unknown>;
  if (typeof window !== 'boolean' || typeof van !== 'boolean' || typeof credit !== 'boolean')
    return null;
  return {
    coin: { symbol: coin.symbol, places: coin.places },
    warnDays,
    creditDays,
    business,
    nudges: { window, van, credit },
    hour,
  };
}
