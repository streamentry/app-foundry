import { at as momentOf, dayOf, isDay } from './days.ts';
import { LINES, type NudgeKind } from './nudgeLines.ts';
import type { Day } from './types.ts';

export type Fired = {
  readonly at: number;
  readonly kind: NudgeKind;
  readonly line: number;
  readonly subject: string;
  /** The app was opened soon after it. */
  readonly answered: boolean;
};
export type Waiting = Omit<Fired, 'answered'> & {
  readonly day: Day;
  readonly hour: number;
  readonly title: string;
  readonly body: string;
};
/** What the phone remembers about its user. Never part of a backup. */
export type Memory = {
  readonly answer: 'yes' | 'no' | null;
  readonly lastVisit: Day | null;
  /** The hour of the first visit on each of the last days. */
  readonly hours: readonly number[];
  readonly past: readonly Fired[];
  readonly waiting: readonly Waiting[];
  readonly copiedAt: number | null;
};
export const NO_MEMORY: Memory = Object.freeze({
  answer: null,
  lastVisit: null,
  hours: Object.freeze([]),
  past: Object.freeze([]),
  waiting: Object.freeze([]),
  copiedAt: null,
});

const FRESH_MS = 48 * 3_600_000;
const KEEP_PAST = 30;
const KEEP_HOURS = 14;
const HABIT = 3;

/** The app is open: every nudge whose time has passed is history, and the latest one was answered if it was recent. */
export function visit(memory: Memory, now: number): Memory {
  // iOS goes by the clock on the wall, so after a flight one may have come before the moment it was planned for.
  const due = memory.waiting.map((w) => ({ ...w, at: Math.min(w.at, momentOf(w.day, w.hour)) }));
  const fired = due.filter((w) => w.at <= now);
  const latest = Math.max(...fired.map((w) => w.at));
  const done = fired.map(({ at, kind, line, subject }): Fired => {
    return { at, kind, line, subject, answered: at === latest && now - at < FRESH_MS };
  });
  const date = new Date(now);
  const today = dayOf(date);
  const again = memory.lastVisit === today;
  if (again && done.length === 0) return memory;
  return {
    ...memory,
    lastVisit: today,
    hours: again ? memory.hours : [...memory.hours, date.getHours()].slice(-KEEP_HOURS),
    past: [...memory.past, ...done].slice(-KEEP_PAST),
    waiting: memory.waiting.filter((_, i) => (due[i]?.at ?? 0) > now),
  };
}

/** The hour the app is most often opened; the more recent one if two are level. Null until there is a habit. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < HABIT) return null;
  const times = new Map<number, number>();
  for (const h of hours) times.set(h, (times.get(h) ?? 0) + 1);
  return hours.reduce((best, h) => ((times.get(h) ?? 0) >= (times.get(best) ?? 0) ? h : best));
}

type Raw = Readonly<Record<string, unknown>>;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function fired(v: unknown): Omit<Fired, 'answered'> | null {
  if (typeof v !== 'object' || v === null) return null;
  const { at, kind, line, subject } = v as Raw;
  const known = (Object.keys(LINES) as NudgeKind[]).find((k) => k === kind);
  if (known === undefined || !isNumber(at) || !isNumber(line) || typeof subject !== 'string')
    return null;
  return { at, kind: known, line, subject };
}
const each = <T>(v: unknown, read: (x: unknown) => T | null): T[] =>
  Array.isArray(v) ? v.flatMap((x) => read(x) ?? []) : [];

/** Whatever cannot be read is left out. The worst that follows is a line that comes twice. */
export function readMemory(text: string | null): Memory {
  let v: unknown = null;
  try {
    v = JSON.parse(text ?? 'null');
  } catch {
    return NO_MEMORY;
  }
  if (typeof v !== 'object' || v === null) return NO_MEMORY;
  const m = v as Raw;
  return {
    answer: m.answer === 'yes' || m.answer === 'no' ? m.answer : null,
    lastVisit: isDay(m.lastVisit) ? m.lastVisit : null,
    hours: each(m.hours, (h) =>
      isNumber(h) && Number.isInteger(h) && h >= 0 && h < 24 ? h : null,
    ),
    past: each(m.past, (x) => {
      const f = fired(x);
      return f === null ? null : { ...f, answered: (x as Raw).answered === true };
    }),
    waiting: each(m.waiting, (x) => {
      const f = fired(x);
      const { day, hour, title, body } = (x ?? {}) as Raw;
      if (f === null || !isDay(day) || typeof title !== 'string' || typeof body !== 'string')
        return null;
      if (!isNumber(hour)) return null;
      return { ...f, day, hour, title, body };
    }),
    copiedAt: isNumber(m.copiedAt) ? m.copiedAt : null,
  };
}
