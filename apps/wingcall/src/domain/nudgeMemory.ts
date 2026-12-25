import { dayOf, isDay, minuteOf } from './days.ts';
import { NUDGE_KINDS, type NudgeKind } from './nudgeLines.ts';
import type { Day } from './types.ts';

export type Planned = {
  readonly kind: NudgeKind;
  readonly recitalId: string;
  readonly line: number;
  readonly day: Day;
  readonly at: number;
};
export type Shown = Planned & { readonly fate: 'answered' | 'ignored' };

/** What the nudges remember between two launches. Not part of a backup. */
export type NudgeMemory = {
  /** The answer to our own question. Null: not asked yet. */
  readonly answer: 'yes' | 'no' | null;
  /** Handed to the phone, soonest first. */
  readonly queue: readonly Planned[];
  readonly shown: readonly Shown[];
  readonly lastVisit: Day | null;
  /** The hour of the first visit on each of the last days. */
  readonly hours: readonly number[];
};

export const NO_MEMORY: NudgeMemory = {
  answer: null,
  queue: [],
  shown: [],
  lastVisit: null,
  hours: [],
};

const KEEP_SHOWN = 30;
const KEEP_HOURS = 7;
const TWO_DAYS = 2 * 86_400_000;

export const queued = (m: NudgeMemory, queue: readonly Planned[]): NudgeMemory => ({
  ...m,
  queue: queue.map(({ kind, recitalId, line, day, at }) => ({ kind, recitalId, line, day, at })),
});

/** The app was opened. What came up since is judged: the newest may have been the reason, the ones before it were not. */
export function visit(m: NudgeMemory, now: number): NudgeMemory {
  const came = m.queue.filter((q) => q.at <= now);
  const judged = came.map((q, i): Shown => {
    const reason = i === came.length - 1 && now - q.at <= TWO_DAYS;
    return { ...q, fate: reason ? 'answered' : 'ignored' };
  });
  const at = new Date(now);
  const today = dayOf(at);
  const again = m.lastVisit === today;
  if (again && came.length === 0) return m;
  return {
    ...m,
    queue: m.queue.filter((q) => q.at > now),
    shown: [...m.shown, ...judged].slice(-KEEP_SHOWN),
    lastVisit: today,
    hours: again ? m.hours : [...m.hours, Math.floor(minuteOf(at) / 60)].slice(-KEEP_HOURS),
  };
}

/** The middle one of the last hours. Two visits are no habit. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < 3) return null;
  return [...hours].sort((a, b) => a - b)[hours.length >> 1] ?? null;
}

function planned(v: unknown): Planned | null {
  if (typeof v !== 'object' || v === null) return null;
  const { kind, recitalId, line, day, at } = v as Record<string, unknown>;
  const known = NUDGE_KINDS.find((k) => k === kind);
  if (!known || typeof recitalId !== 'string' || !isDay(day)) return null;
  if (!Number.isSafeInteger(line) || (line as number) < 0 || !Number.isSafeInteger(at)) return null;
  return { kind: known, recitalId, line: line as number, day, at: at as number };
}
const all = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

/** Forgiving: a lost memory costs a repeated line at worst. A lost answer is not a yes. */
export function readMemory(text: string | null): NudgeMemory {
  let v: unknown;
  try {
    v = JSON.parse(text ?? '');
  } catch {
    return NO_MEMORY;
  }
  if (typeof v !== 'object' || v === null) return NO_MEMORY;
  const { answer, queue, shown, lastVisit, hours } = v as Record<string, unknown>;
  return {
    answer: answer === 'yes' || answer === 'no' ? answer : null,
    queue: all(queue).flatMap((q) => planned(q) ?? []),
    shown: all(shown).flatMap((s) => {
      const p = planned(s);
      const fate = (s as { fate?: unknown } | null)?.fate;
      return p && (fate === 'answered' || fate === 'ignored') ? [{ ...p, fate }] : [];
    }),
    lastVisit: isDay(lastVisit) ? lastVisit : null,
    hours: all(hours).filter(
      (h): h is number => typeof h === 'number' && Number.isInteger(h) && h >= 0 && h < 24,
    ),
  };
}
