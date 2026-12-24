import { dayOf, isDay, type Day } from './days.ts';
import type { FiredNudge, NudgeKind } from './nudges.ts';

/** What the reminders need to remember between launches. Kept on the phone; never exported. */
export type Memory = {
  /** Reminders whose time has passed, oldest first. */
  readonly history: readonly FiredNudge[];
  /** The one scheduled now, if any. It joins the history only once its time has passed. */
  readonly pending: (FiredNudge & { readonly fireAt: number }) | null;
  readonly lastOpenDay: Day | null;
  /** The hour of the first opening on each recent day, oldest first. */
  readonly openHours: readonly number[];
  /** What the owner said to reminders. Null until there is an answer, so a question cut short is put again. */
  readonly answer: 'yes' | 'no' | null;
};

export const EMPTY_MEMORY: Memory = Object.freeze({
  history: Object.freeze([]),
  pending: null,
  lastOpenDay: null,
  openHours: Object.freeze([]),
  answer: null,
});

const KEEP_HISTORY = 24;
const KEEP_HOURS = 14;
const ENOUGH_HOURS = 3;

/** Moves a pending reminder whose time has passed into the history. */
export function settle(memory: Memory, now: number): Memory {
  const { pending } = memory;
  if (pending === null || pending.fireAt > now) return memory;
  const { day, kind, line } = pending;
  return {
    ...memory,
    pending: null,
    history: [...memory.history, { day, kind, line }].slice(-KEEP_HISTORY),
  };
}

/** The app came to the front. Settle first, so that a reminder shown since the last opening is counted. */
export function opened(memory: Memory, now: number): Memory {
  const settled = settle(memory, now);
  const date = new Date(now);
  const today = dayOf(date);
  if (settled.lastOpenDay === today) return settled;
  return {
    ...settled,
    lastOpenDay: today,
    openHours: [...settled.openHours, date.getHours()].slice(-KEEP_HOURS),
  };
}

/** The hour the app is most often opened, the later habit winning a tie; null until there are a few days to go by. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < ENOUGH_HOURS) return null;
  const times = (h: number): number => hours.filter((x) => x === h).length;
  return hours.reduce((best, h) => (times(h) >= times(best) ? h : best));
}

const KINDS: readonly NudgeKind[] = ['overdue', 'tally'];
const isHour = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 23;

function readFired(v: unknown): FiredNudge | null {
  if (typeof v !== 'object' || v === null) return null;
  const { day, kind, line } = v as Record<string, unknown>;
  const known = KINDS.find((k) => k === kind);
  if (
    !isDay(day) ||
    known === undefined ||
    typeof line !== 'number' ||
    !Number.isInteger(line) ||
    line < 0
  )
    return null;
  return { day, kind: known, line };
}

/** Reads stored memory. Anything unusable is dropped: at worst one reminder line is repeated. */
export function readMemory(text: string | null): Memory {
  try {
    const v: unknown = JSON.parse(text ?? 'null');
    if (typeof v !== 'object' || v === null) return EMPTY_MEMORY;
    const m = v as Record<string, unknown>;
    const fired = readFired(m.pending);
    const fireAt = (m.pending as { fireAt?: unknown } | null | undefined)?.fireAt;
    return {
      history: Array.isArray(m.history)
        ? m.history.map(readFired).filter((x): x is FiredNudge => x !== null)
        : [],
      pending: fired !== null && typeof fireAt === 'number' ? { ...fired, fireAt } : null,
      lastOpenDay: isDay(m.lastOpenDay) ? m.lastOpenDay : null,
      openHours: Array.isArray(m.openHours) ? m.openHours.filter(isHour) : [],
      answer: m.answer === 'yes' || m.answer === 'no' ? m.answer : null,
    };
  } catch {
    return EMPTY_MEMORY;
  }
}
