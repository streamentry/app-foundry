import type { DateOrder } from './dates.ts';
import type { Currency } from './money.ts';

export type NudgeKind = 'walk' | 'month' | 'quiet';

export interface NudgePrefs {
  /** A morning note on days with dates to check. */
  readonly walk: boolean;
  /** Last month's losses, once, at the start of a month. */
  readonly month: boolean;
  /** One note when the log has no open batches. */
  readonly quiet: boolean;
  /** Hour of the morning for every note, 6 to 11. */
  readonly hour: number;
}

export interface Planned {
  readonly kind: NudgeKind;
  readonly at: number;
  /** What the note was about: the month for `month`, the newest batch for `quiet`, the day for `walk`. */
  readonly tag: string;
  /** The line it carries, remembered once delivered so the next one differs. */
  readonly line: number;
}
export interface NudgeLog {
  /** The line last delivered for each kind, so the next one differs. */
  readonly lastLine: Readonly<Record<NudgeKind, number>>;
  /** The month whose losses were already announced. */
  readonly monthSent: string | null;
  /** The quiet spell already announced, named by its newest batch. */
  readonly quietSent: string | null;
  readonly planned: readonly Planned[];
}

export interface AppSettings {
  readonly order: DateOrder;
  readonly currency: Currency;
  /** Per cent suggested for each markdown step. */
  readonly firstPct: number;
  readonly finalPct: number;
  readonly nudges: NudgePrefs;
  /** The offer to turn notes on has been made; it is made once. */
  readonly nudgeAsked: boolean;
  readonly lastOpenAt: number;
  readonly log: NudgeLog;
}

export const EMPTY_LOG: NudgeLog = {
  lastLine: { walk: -1, month: -1, quiet: -1 },
  monthSent: null,
  quietSent: null,
  planned: [],
};

export const MIN_HOUR = 6;
export const MAX_HOUR = 11;
export const PCT_CHOICES: readonly number[] = [10, 20, 25, 30, 40, 50, 60, 75, 90];

/** "US" from "en-US" or "en_US"; null when the locale names no region. */
export function regionOf(locale: string): string | null {
  const m = /[-_]([A-Za-z]{2})(?:[-_.@]|$)/.exec(locale);
  return m ? m[1]!.toUpperCase() : null;
}

const MONTH_FIRST = new Set(['US', 'PH', 'BZ', 'FM', 'PW']);
const EURO = new Set(['AT', 'BE', 'DE', 'ES', 'FI', 'FR', 'GR', 'IE', 'IT', 'NL', 'PT']);
function currencyOf(region: string | null): Currency {
  if (region === null) return { symbol: '', decimals: 2 };
  if (['US', 'CA', 'AU', 'NZ', 'SG'].includes(region)) return { symbol: '$', decimals: 2 };
  if (region === 'GB') return { symbol: '£', decimals: 2 };
  if (EURO.has(region)) return { symbol: '€', decimals: 2 };
  if (region === 'JP') return { symbol: '¥', decimals: 0 };
  if (region === 'VN') return { symbol: '₫', decimals: 0 };
  if (region === 'KR') return { symbol: '₩', decimals: 0 };
  if (region === 'IN') return { symbol: '₹', decimals: 2 };
  return { symbol: '', decimals: 2 };
}

export function defaultSettings(region: string | null): AppSettings {
  return {
    order: region !== null && MONTH_FIRST.has(region) ? 'MDY' : 'DMY',
    currency: currencyOf(region),
    firstPct: 30,
    finalPct: 50,
    nudges: { walk: false, month: false, quiet: false, hour: 8 },
    nudgeAsked: false,
    lastOpenAt: 0,
    log: EMPTY_LOG,
  };
}

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : {};
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const int = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback;
const str = (v: unknown): string | null => (typeof v === 'string' && v.length <= 40 ? v : null);
const kind = (v: unknown): NudgeKind | null =>
  v === 'walk' || v === 'month' || v === 'quiet' ? v : null;

/** Reads saved preferences, keeping each one that is still valid and defaulting each one that is not. */
export function parseSettings(raw: string | null, region: string | null): AppSettings {
  const d = defaultSettings(region);
  let v: Raw = {};
  try {
    v = obj(raw === null ? null : JSON.parse(raw));
  } catch {
    return d;
  }
  const c = obj(v.currency);
  const n = obj(v.nudges);
  const l = obj(v.log);
  const last = obj(l.lastLine);
  const planned = Array.isArray(l.planned) ? l.planned : [];
  const symbol =
    typeof c.symbol === 'string' && c.symbol.length <= 3 ? c.symbol : d.currency.symbol;
  return {
    order: v.order === 'DMY' || v.order === 'MDY' ? v.order : d.order,
    currency: {
      symbol,
      decimals: c.decimals === 0 || c.decimals === 2 ? c.decimals : d.currency.decimals,
    },
    firstPct: int(v.firstPct, 1, 99, d.firstPct),
    finalPct: int(v.finalPct, 1, 99, d.finalPct),
    nudges: {
      walk: bool(n.walk, false),
      month: bool(n.month, false),
      quiet: bool(n.quiet, false),
      hour: int(n.hour, MIN_HOUR, MAX_HOUR, d.nudges.hour),
    },
    nudgeAsked: bool(v.nudgeAsked, false),
    lastOpenAt: int(v.lastOpenAt, 0, Number.MAX_SAFE_INTEGER, 0),
    log: {
      lastLine: {
        walk: int(last.walk, -1, 99, -1),
        month: int(last.month, -1, 99, -1),
        quiet: int(last.quiet, -1, 99, -1),
      },
      monthSent: str(l.monthSent),
      quietSent: str(l.quietSent),
      planned: planned.flatMap((p): Planned[] => {
        const r = obj(p);
        const k = kind(r.kind);
        const at = int(r.at, 0, Number.MAX_SAFE_INTEGER, -1);
        const tag = str(r.tag);
        const line = int(r.line, 0, 99, 0);
        return k && at >= 0 && tag !== null ? [{ kind: k, at, tag, line }] : [];
      }),
    },
  };
}
