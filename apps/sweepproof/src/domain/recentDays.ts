import { addDays } from './dates.ts';
import { dayState } from './missed.ts';
import type { DayState, Site, Visit } from './types.ts';

export interface RecentDay {
  readonly date: string;
  readonly state: DayState;
}

/** The `count` dates ending with `today` (ascending), each with its dayState. Pure. */
export function recentDays(site: Site, visits: readonly Visit[], today: string, now: number, count: number): RecentDay[] {
  if (!Number.isInteger(count) || count < 1 || count > 366) throw new RangeError('count must be an integer from 1 to 366');
  const days: RecentDay[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    days.push({ date, state: dayState(site, visits, date, today, now) });
  }
  return days;
}

export interface RecentSummary {
  readonly done: number;
  readonly withIssues: number;
  readonly missed: number;
  readonly expected: number;
}

/** Counts: done = 'done'; withIssues = 'doneWithIssues'; missed = 'missed'; expected = days that are expected (state !== 'notExpected'). */
export function summarizeDays(days: readonly RecentDay[]): RecentSummary {
  let done = 0;
  let withIssues = 0;
  let missed = 0;
  let expected = 0;
  for (const { state } of days) {
    if (state === 'done') done += 1;
    else if (state === 'doneWithIssues') withIssues += 1;
    else if (state === 'missed') missed += 1;
    if (state !== 'notExpected') expected += 1;
  }
  return { done, withIssues, missed, expected };
}

/** Spoken summary, e.g. "Last 4 weeks: 14 done, 2 with issues, 1 missed." */
export function recentDaysLabel(days: readonly RecentDay[]): string {
  const weeks = Math.round(days.length / 7);
  const span = weeks === 1 ? 'Last week' : `Last ${weeks} weeks`;
  const s = summarizeDays(days);
  if (s.expected === 0) return `${span}: no days expected.`;
  return `${span}: ${s.done} done, ${s.withIssues} with issues, ${s.missed} missed.`;
}
