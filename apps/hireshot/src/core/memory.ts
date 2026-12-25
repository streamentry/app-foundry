import { demand, list, maybe, moment, oneOf, orNull, raw, text, whole } from './field.ts';
import { NUDGE_KINDS, type NudgeKind } from './settings.ts';
import type { Day } from './time.ts';

/** A nudge that was shown: what it was about and which line it used. */
export type Told = {
  readonly kind: NudgeKind;
  readonly hire: string;
  readonly line: number;
  readonly day: Day;
};
export type Waiting = Told & { readonly at: number };
export type Memory = {
  /** The answer to the one question about nudges. Null: not asked yet. */
  readonly answer: 'yes' | 'no' | null;
  readonly lastVisit: number | null;
  /** Hours of the day at which the app was opened, latest last. */
  readonly hours: readonly number[];
  /** Nudges in a row that were not followed by a visit. */
  readonly ignored: number;
  readonly told: readonly Told[];
  readonly waiting: readonly Waiting[];
};
export const BLANK: Memory = {
  answer: null,
  lastVisit: null,
  hours: [],
  ignored: 0,
  told: [],
  waiting: [],
};
const MOST_HOURS = 15;
const MOST_TOLD = 90;
const MOST_IGNORED = 10;
const ANSWERED_WITHIN = 48 * 3_600_000;

/** The app was opened. Whatever was due before now has been shown by the phone. */
export function onVisit(memory: Memory, now: number): Memory {
  const shown = memory.waiting.filter((w) => w.at <= now);
  const last = shown.at(-1);
  const ignored =
    last === undefined
      ? memory.ignored
      : now - last.at <= ANSWERED_WITHIN
        ? 0
        : Math.min(MOST_IGNORED, memory.ignored + shown.length);
  const told = shown.map(({ kind, hire, line, day }): Told => ({ kind, hire, line, day }));
  return {
    ...memory,
    ignored,
    lastVisit: now,
    hours: [...memory.hours, new Date(now).getHours()].slice(-MOST_HOURS),
    told: [...memory.told, ...told].slice(-MOST_TOLD),
    waiting: memory.waiting.filter((w) => w.at > now),
  };
}
export const scheduled = (memory: Memory, nudges: readonly Waiting[]): Memory => ({
  ...memory,
  waiting: nudges.map(({ kind, hire, line, day, at }) => ({ kind, hire, line, day, at })),
});
const ENOUGH_HOURS = 5;
/** The middle of the recent hours, so that one late evening does not move it. Null until there are a few. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < ENOUGH_HOURS) return null;
  const sorted = [...hours].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

const MOST_LINE = 50;
const told = (value: unknown): Told => {
  const { kind, hire, line, day } = raw(value);
  const date = text(day, 10);
  demand(/^\d{4}-\d{2}-\d{2}$/.test(date));
  return {
    kind: oneOf(kind, NUDGE_KINDS),
    hire: text(hire, 36),
    line: whole(line, 0, MOST_LINE),
    day: date,
  };
};
export const inspectMemory = (value: unknown): Memory | null =>
  orNull(() => {
    const m = raw(value);
    return {
      answer: maybe(m.answer, (answer) => oneOf(answer, ['yes', 'no'] as const)),
      lastVisit: maybe(m.lastVisit, moment),
      hours: list(m.hours, MOST_HOURS).map((h) => whole(h, 0, 23)),
      ignored: whole(m.ignored, 0, MOST_IGNORED),
      told: list(m.told, MOST_TOLD).map(told),
      waiting: list(m.waiting, MOST_TOLD).map((w) => ({ ...told(w), at: moment(raw(w).at) })),
    };
  });
