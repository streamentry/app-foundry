import { isRecord } from './check.ts';
import { dayOf, isDay, type Day } from './days.ts';
import { NUDGE_KINDS, type Nudge, type Shown } from './nudges.ts';

/** What has to be known about nudges from one launch to the next. It is not part of a backup. */
export type NudgeMemory = {
  /** The owner's own answer. Null until asked. */
  readonly answer: 'yes' | 'no' | null;
  readonly waiting: Omit<Shown, 'fate'> | null;
  /** Oldest first. */
  readonly history: readonly Shown[];
  readonly lastVisit: Day | null;
  /** Hour of the first visit on each of the last days. */
  readonly hours: readonly number[];
};
export const NO_MEMORY: NudgeMemory = {
  answer: null,
  waiting: null,
  history: [],
  lastVisit: null,
  hours: [],
};

const KEEP = { shown: 30, hours: 9 } as const;
const HOUR = 3_600_000;
/** Opened within two days of a nudge: it was read. */
const READ_WITHIN = 48 * HOUR;

/** Notes what is waiting now. Hands back the same object when that was known, so nothing is written for nothing. */
export function remember(memory: NudgeMemory, nudge: Nudge | null): NudgeMemory {
  const { waiting } = memory;
  if (nudge === null) return waiting === null ? memory : { ...memory, waiting: null };
  const { kind, subject, line, day, at } = nudge;
  const known =
    waiting?.kind === kind &&
    waiting.subject === subject &&
    waiting.line === line &&
    waiting.at === at;
  return known ? memory : { ...memory, waiting: { kind, subject, line, day, at } };
}

/** Once its time has come, a waiting nudge has been shown. */
export function settle(memory: NudgeMemory, now: number): NudgeMemory {
  const { waiting, history } = memory;
  if (waiting === null || waiting.at > now) return memory;
  const shown: Shown = { ...waiting, fate: 'open' };
  return { ...memory, waiting: null, history: [...history, shown].slice(-KEEP.shown) };
}

/** The app came to the front. Nudges shown since last time get their fate, and the first visit of a day its hour. */
export function visit(before: NudgeMemory, now: number): NudgeMemory {
  const memory = settle(before, now);
  const today = dayOf(new Date(now));
  const judge = (s: Shown): Shown =>
    s.fate === 'open' ? { ...s, fate: now - s.at <= READ_WITHIN ? 'answered' : 'ignored' } : s;
  const history = memory.history.some((s) => s.fate === 'open')
    ? memory.history.map(judge)
    : memory.history;
  if (memory.lastVisit !== today) {
    const hours = [...memory.hours, new Date(now).getHours()].slice(-KEEP.hours);
    return { ...memory, history, hours, lastVisit: today };
  }
  return history === memory.history ? memory : { ...memory, history };
}

/** The middle one of the last hours. Two days are no habit yet. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < 3) return null;
  return [...hours].sort((a, b) => a - b)[hours.length >> 1] ?? null;
}

const count = (v: unknown, most = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most;

function readShown(v: unknown): Shown | null {
  if (!isRecord(v)) return null;
  const { subject, line, day, at } = v;
  const kind = NUDGE_KINDS.find((k) => k === v.kind);
  if (!kind || typeof subject !== 'string' || !count(line) || !count(at) || !isDay(day))
    return null;
  const fate = v.fate === 'answered' || v.fate === 'ignored' ? v.fate : 'open';
  return { kind, subject, line, day, at, fate };
}

/** Takes what it can use. Losing this costs a repeated line at worst, and the question is asked once more. */
export function readMemory(text: string | null): NudgeMemory {
  let v: unknown;
  try {
    v = JSON.parse(text || 'null');
  } catch {
    return NO_MEMORY;
  }
  if (!isRecord(v)) return NO_MEMORY;
  const waiting = readShown(v.waiting);
  const list = (of: unknown): readonly unknown[] => (Array.isArray(of) ? of : []);
  return {
    answer: v.answer === 'yes' || v.answer === 'no' ? v.answer : null,
    waiting: waiting && {
      kind: waiting.kind,
      subject: waiting.subject,
      line: waiting.line,
      day: waiting.day,
      at: waiting.at,
    },
    history: list(v.history).flatMap((s) => readShown(s) ?? []),
    lastVisit: isDay(v.lastVisit) ? v.lastVisit : null,
    hours: list(v.hours).filter((h): h is number => count(h, 23)),
  };
}
