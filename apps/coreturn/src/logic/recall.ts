import { isDay } from './day.ts';
import type { Nudge, Told } from './nudges.ts';
import { NUDGES, type NudgeKind } from './prefs.ts';

/** What the app remembers in order to stay polite. Nothing in here is about cores beyond their ids. */
export type Recall = {
  /** What the owner said to nudges; null when not asked yet. */
  readonly answer: 'yes' | 'no' | null;
  readonly lastVisit: number | null;
  /** Hours of the latest visits, newest last. */
  readonly hours: readonly number[];
  readonly ignored: number;
  readonly waiting: readonly (Told & { readonly at: number })[];
  readonly past: readonly Told[];
};
export const BLANK: Recall = {
  answer: null,
  lastVisit: null,
  hours: [],
  ignored: 0,
  waiting: [],
  past: [],
};
const HOURS_KEPT = 15;
const PAST_KEPT = 40;
const HABIT = 5;
const ANSWERED_WITHIN = 48 * 3_600_000;

const bare = ({ kind, subject, line, day }: Told): Told => ({ kind, subject, line, day });

/** Nudges whose time has come move from the plan to the past. The same object comes back when none has. */
export function settle(recall: Recall, now: number): Recall {
  const shown = recall.waiting.filter((n) => n.at <= now);
  if (shown.length === 0) return recall;
  return {
    ...recall,
    waiting: recall.waiting.filter((n) => n.at > now),
    past: [...recall.past, ...shown.map(bare)].slice(-PAST_KEPT),
  };
}

/** The app was opened. Soon after a nudge that counts as an answer; much later it does not. */
export function visited(recall: Recall, now: number): Recall {
  const shown = recall.waiting.filter((n) => n.at <= now);
  const latest = shown.at(-1);
  const answered = latest !== undefined && now - latest.at <= ANSWERED_WITHIN;
  return {
    ...settle(recall, now),
    ignored: answered ? 0 : recall.ignored + shown.length,
    lastVisit: now,
    hours: [...recall.hours, new Date(now).getHours()].slice(-HOURS_KEPT),
  };
}

export const planned = (recall: Recall, plan: readonly Nudge[]): Recall => ({
  ...recall,
  waiting: plan.map((n) => ({ ...bare(n), at: n.at })),
});

/** The hour at which the app is opened most, once there are enough visits to tell. */
export function usualHour(hours: readonly number[]): number | null {
  if (hours.length < HABIT) return null;
  const times = (hour: number): number => hours.filter((h) => h === hour).length;
  return hours.reduce((best, hour) => (times(hour) >= times(best) ? hour : best));
}

const isKind = (v: unknown): v is NudgeKind => NUDGES.some((kind) => kind === v);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const isTold = (v: unknown): v is Told => {
  if (typeof v !== 'object' || v === null) return false;
  const { kind, subject, line, day } = v as Record<string, unknown>;
  return isKind(kind) && typeof subject === 'string' && isCount(line) && isDay(day);
};

/** A memory that cannot be read may have held a no, so it is taken for one. */
export function readRecall(text: string | null): Recall {
  if (text === null) return BLANK;
  const silent: Recall = { ...BLANK, answer: 'no' };
  let v: Record<string, unknown>;
  try {
    v = { ...(JSON.parse(text) as object) };
  } catch {
    return silent;
  }
  const { answer, lastVisit, hours, ignored, waiting, past } = v;
  if (answer !== null && answer !== 'yes' && answer !== 'no') return silent;
  if (lastVisit !== null && !isCount(lastVisit)) return silent;
  if (!isCount(ignored) || !Array.isArray(hours) || !hours.every(isCount)) return silent;
  if (!Array.isArray(past) || !past.every(isTold)) return silent;
  const timed = (n: unknown): n is Recall['waiting'][number] =>
    isTold(n) && isCount((n as unknown as Record<string, unknown>).at);
  if (!Array.isArray(waiting) || !waiting.every(timed)) return silent;
  return {
    answer,
    lastVisit,
    hours,
    ignored,
    past: past.map(bare),
    waiting: waiting.map((n) => ({ ...bare(n), at: n.at })),
  };
}
