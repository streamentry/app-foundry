import {
  EMPTY_LOG,
  FIRST_HOUR,
  LAST_HOUR,
  NUDGE_KINDS,
  type NudgeKind,
  type NudgeLog,
  type NudgePrefs,
  type Planned,
  type Sent,
} from './nudges.ts';
import type { LengthUnit, WeightUnit } from './types.ts';

export interface AppSettings {
  readonly weight: WeightUnit;
  readonly length: LengthUnit;
  readonly nudges: NudgePrefs;
  /** The one-time question about notes has been put. */
  readonly nudgeAsked: boolean;
  readonly lastOpenAt: number;
  readonly log: NudgeLog;
}

export const DEFAULT_SETTINGS: AppSettings = {
  weight: 'kg',
  length: 'm',
  nudges: { unsent: false, bed: false, week: false, hour: 7 },
  nudgeAsked: false,
  lastOpenAt: 0,
  log: EMPTY_LOG,
};

type Raw = Record<string, unknown>;
const record = (v: unknown): Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : {};
const isKind = (v: unknown): v is NudgeKind => NUDGE_KINDS.includes(v as NudgeKind);
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const when = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function sent(v: unknown): Sent | null {
  const r = record(v);
  return isKind(r.kind) && count(r.line) && when(r.at)
    ? { kind: r.kind, line: r.line, at: r.at }
    : null;
}
function planned(v: unknown): Planned | null {
  const base = sent(v);
  const r = record(v);
  return base && typeof r.title === 'string' && typeof r.body === 'string'
    ? { ...base, title: r.title, body: r.body }
    : null;
}
function log(v: unknown): NudgeLog {
  const r = record(v);
  const history = Array.isArray(r.history)
    ? r.history
        .map(sent)
        .filter((s): s is Sent => s !== null)
        .slice(-12)
    : [];
  return { planned: planned(r.planned), history, ignored: count(r.ignored) ? r.ignored : 0 };
}

/** Saved preferences, with anything missing or odd replaced by its default. Never throws. */
export function parseSettings(raw: string | null): AppSettings {
  let doc: unknown = null;
  try {
    doc = raw === null ? null : JSON.parse(raw);
  } catch {
    doc = null;
  }
  const r = record(doc);
  const n = record(r.nudges);
  const d = DEFAULT_SETTINGS;
  const hour =
    typeof n.hour === 'number' &&
    Number.isInteger(n.hour) &&
    n.hour >= FIRST_HOUR &&
    n.hour <= LAST_HOUR
      ? n.hour
      : d.nudges.hour;
  return {
    weight: r.weight === 'lb' || r.weight === 'kg' ? r.weight : d.weight,
    length: r.length === 'ft' || r.length === 'm' ? r.length : d.length,
    nudges: { unsent: n.unsent === true, bed: n.bed === true, week: n.week === true, hour },
    nudgeAsked: r.nudgeAsked === true,
    lastOpenAt: when(r.lastOpenAt) ? r.lastOpenAt : 0,
    log: log(r.log),
  };
}
