import { DEFAULT_NUDGES, EMPTY_LOG, LINES, type NudgeLog, type NudgePrefs, type SentNudge } from './nudges.ts';

export const STALE_CHOICES = [7, 14, 30] as const;

export interface AppSettings {
  /** Days after which a price is shown as old. */
  readonly staleDays: number;
  readonly nudges: NudgePrefs;
  /** The one-time offer to turn on nudges was answered. */
  readonly nudgeAsked: boolean;
  readonly lastOpenAt: number;
  readonly log: NudgeLog;
}

export const DEFAULT_SETTINGS: AppSettings = { staleDays: 14, nudges: DEFAULT_NUDGES, nudgeAsked: false, lastOpenAt: 0, log: EMPTY_LOG };

const REGION_CURRENCY: Readonly<Record<string, string>> = {
  US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', NZ: 'NZD', IN: 'INR', JP: 'JPY', VN: 'VND',
  IE: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', BE: 'EUR', AT: 'EUR', PT: 'EUR', FI: 'EUR', GR: 'EUR',
};
/** First-run guess from the device region ("en-GB"); US dollars when unknown. */
export const currencyForTag = (tag: string): string => REGION_CURRENCY[tag.split('-').find((p, i) => i > 0 && /^[A-Z]{2}$/.test(p)) ?? ''] ?? 'USD';

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : {});
const num = (v: unknown, min: number, max: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : or);

function sent(v: unknown): SentNudge | null {
  const s = obj(v);
  if (s.kind !== 'stale' && s.kind !== 'close') return null;
  return { kind: s.kind, line: Math.trunc(num(s.line, 0, LINES[s.kind].length - 1, 0)), at: num(s.at, 0, 1e15, 0), itemId: typeof s.itemId === 'string' ? s.itemId : '' };
}

/** Settings are preferences: anything unreadable falls back to its own default instead of blocking the app. */
export function parseSettings(raw: string | null): AppSettings {
  if (raw === null) return DEFAULT_SETTINGS;
  let s: Raw;
  try { s = obj(JSON.parse(raw)); } catch { return DEFAULT_SETTINGS; }
  const n = obj(s.nudges);
  const log = obj(s.log);
  const planned = obj(log.planned);
  const base = sent(planned);
  const { title, body } = planned;
  return {
    staleDays: STALE_CHOICES.find((d) => d === s.staleDays) ?? 14,
    nudges: { stale: n.stale === true, close: n.close === true, hour: num(n.hour, 8, 20, 10) },
    nudgeAsked: s.nudgeAsked === true,
    lastOpenAt: num(s.lastOpenAt, 0, 1e15, 0),
    log: {
      planned: base && base.itemId !== '' && typeof title === 'string' && typeof body === 'string' ? { ...base, title, body } : null,
      history: Array.isArray(log.history) ? log.history.map(sent).filter((x): x is SentNudge => x !== null).slice(-20) : [],
      ignored: Math.trunc(num(log.ignored, 0, 99, 0)),
    },
  };
}
