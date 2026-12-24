import { DEFAULT_NUDGES, EMPTY_LOG, KINDS, LINES, type NudgeLog, type NudgePrefs, type SentNudge } from './nudges.ts';
import { CUSHIONS } from './truck.ts';

export interface AppSettings {
  /** Percent added on top of the learned amount. */
  readonly cushion: number;
  readonly nudges: NudgePrefs;
  /** The one-time offer to turn on nudges was answered. */
  readonly nudgeAsked: boolean;
  readonly lastOpenAt: number;
  readonly log: NudgeLog;
}
export const DEFAULT_SETTINGS: AppSettings = { cushion: 10, nudges: DEFAULT_NUDGES, nudgeAsked: false, lastOpenAt: 0, log: EMPTY_LOG };

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : {});
const num = (v: unknown, min: number, max: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : or);

function sent(v: unknown): SentNudge | null {
  const s = obj(v);
  const kind = KINDS.find((k) => k === s.kind);
  if (!kind || typeof s.about !== 'string') return null;
  return { kind, line: Math.trunc(num(s.line, 0, LINES[kind].length - 1, 0)), at: num(s.at, 0, 1e15, 0), about: s.about };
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
    cushion: CUSHIONS.find((c) => c === s.cushion) ?? DEFAULT_SETTINGS.cushion,
    nudges: { close: n.close === true, plan: n.plan === true, short: n.short === true, hour: Math.trunc(num(n.hour, 8, 20, DEFAULT_NUDGES.hour)) },
    nudgeAsked: s.nudgeAsked === true,
    lastOpenAt: num(s.lastOpenAt, 0, 1e15, 0),
    log: {
      planned: base && typeof title === 'string' && typeof body === 'string' ? { ...base, title, body } : null,
      history: Array.isArray(log.history) ? log.history.map(sent).filter((x): x is SentNudge => x !== null).slice(-20) : [],
      ignored: Math.trunc(num(log.ignored, 0, 99, 0)),
    },
  };
}
