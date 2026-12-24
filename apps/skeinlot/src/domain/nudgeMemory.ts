import { dayOf, isDay, type Day } from './days.ts';
import { NUDGE_KINDS, type Nudge, type Shown } from './nudges.ts';

/** What nudges need to know from one launch to the next. It stays out of backups. */
export type NudgeMemory = {
  /** What the owner said when asked. Null: not asked yet, or not answered. */
  readonly answer: 'yes' | 'no' | null;
  readonly waiting: Omit<Shown, 'fate'> | null;
  readonly history: readonly Shown[];
  readonly lastVisit: Day | null;
  /** Hour of the first visit on recent days, oldest first. */
  readonly hours: readonly number[];
};

export const NO_MEMORY: NudgeMemory = Object.freeze({
  answer: null,
  waiting: null,
  history: Object.freeze([]),
  lastVisit: null,
  hours: Object.freeze([]),
});

const KEPT_NUDGES = 40;
const KEPT_HOURS = 9;
/** A visit within two days of a nudge counts as an answer to it. */
const ANSWER_MS = 48 * 3_600_000;

/** The same object comes back when nothing is new, so that nothing is written for it. */
export function remember(memory: NudgeMemory, nudge: Nudge | null): NudgeMemory {
  const old = memory.waiting;
  if (nudge === null) return old === null ? memory : { ...memory, waiting: null };
  const { kind, subject, line, at, day } = nudge;
  const same = old?.at === at && old.kind === kind && old.subject === subject && old.line === line;
  return same ? memory : { ...memory, waiting: { kind, subject, line, at, day } };
}

/** A waiting nudge whose time has come has been shown. */
export function settle(memory: NudgeMemory, now: number): NudgeMemory {
  if (memory.waiting === null || memory.waiting.at > now) return memory;
  const shown: Shown = { ...memory.waiting, fate: 'open' };
  return { ...memory, waiting: null, history: [...memory.history, shown].slice(-KEPT_NUDGES) };
}

/** The app was opened: nudges shown since the last visit were either the reason or were ignored. */
export function visit(memory: NudgeMemory, now: number): NudgeMemory {
  const settled = settle(memory, now);
  const at = new Date(now);
  const today = dayOf(at);
  const judged = settled.history.some((s) => s.fate === 'open')
    ? {
        ...settled,
        history: settled.history.map((s): Shown =>
          s.fate === 'open' ? { ...s, fate: now - s.at <= ANSWER_MS ? 'answered' : 'ignored' } : s,
        ),
      }
    : settled;
  if (judged.lastVisit === today) return judged;
  return {
    ...judged,
    lastVisit: today,
    hours: [...judged.hours, at.getHours()].slice(-KEPT_HOURS),
  };
}

/** The middle one of the recent hours; null until three days say something about a habit. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < 3) return null;
  return [...hours].sort((a, b) => a - b)[Math.floor(hours.length / 2)] ?? null;
}

const whole = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

function readShown(v: unknown): Shown | null {
  if (typeof v !== 'object' || v === null) return null;
  const r = v as Record<string, unknown>;
  const kind = NUDGE_KINDS.find((k) => k === r.kind);
  const fate = (['open', 'answered', 'ignored'] as const).find((f) => f === r.fate) ?? 'open';
  if (!kind || typeof r.subject !== 'string' || !whole(r.line) || !whole(r.at) || !isDay(r.day))
    return null;
  return { kind, subject: r.subject, line: r.line, at: r.at, day: r.day, fate };
}

/** Lenient on purpose: the worst that lost memory can do is repeat a line. A lost answer is asked for again. */
export function readMemory(text: string | null): NudgeMemory {
  let v: unknown;
  try {
    v = JSON.parse(text ?? 'null');
  } catch {
    return NO_MEMORY;
  }
  if (typeof v !== 'object' || v === null) return NO_MEMORY;
  const r = v as Record<string, unknown>;
  const waiting = readShown(r.waiting);
  return {
    answer: r.answer === 'yes' || r.answer === 'no' ? r.answer : null,
    waiting: waiting && {
      kind: waiting.kind,
      subject: waiting.subject,
      line: waiting.line,
      at: waiting.at,
      day: waiting.day,
    },
    history: Array.isArray(r.history)
      ? r.history.map(readShown).filter((s): s is Shown => s !== null)
      : [],
    lastVisit: isDay(r.lastVisit) ? r.lastVisit : null,
    hours: Array.isArray(r.hours) ? r.hours.filter((h): h is number => whole(h) && h <= 23) : [],
  };
}
