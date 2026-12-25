import { addDays, localDateKey, type DateKey } from './dates.ts';
import { OUTCOME_LABELS, type Entry, type HandoverEntry } from './types.ts';

export type DayState = 'none' | 'onTime' | 'late' | 'missed' | 'cancelled';
export type TimelineFilter = 'all' | 'late' | 'incidents' | 'expenses';

export interface DayCell {
  readonly key: DateKey;
  readonly state: DayState;
}

const SEVERITY: Readonly<Record<DayState, number>> = { none: 0, onTime: 1, cancelled: 2, late: 3, missed: 4 };

export const entryDay = (e: Entry): DateKey => localDateKey(e.occurredAt, e.utcOffsetMin);

function stateOf(h: HandoverEntry): DayState {
  switch (h.outcome) {
    case 'ON_TIME': return 'onTime';
    case 'LATE': return 'late';
    case 'MISSED': return 'missed';
    case 'CANCELLED_AHEAD': return 'cancelled';
  }
}

/** The worst handover outcome on a day: missed, then late, then cancelled, then on time. Withdrawn entries are ignored. */
export function dayState(entries: readonly Entry[], key: DateKey): DayState {
  let worst: DayState = 'none';
  for (const e of entries) {
    if (e.kind !== 'handover' || e.withdrawn || entryDay(e) !== key) continue;
    const s = stateOf(e);
    if (SEVERITY[s] > SEVERITY[worst]) worst = s;
  }
  return worst;
}

export const MAX_WEEKS_BACK = 52;

/** Seven days ending `weeksBack` weeks before today (0 = the week ending today), oldest first. */
export function weekCells(entries: readonly Entry[], today: DateKey, weeksBack = 0): DayCell[] {
  const end = addDays(today, -7 * weeksBack);
  return [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const key = addDays(end, -back);
    return { key, state: dayState(entries, key) };
  });
}

export interface HandoverSummary {
  readonly total: number;
  readonly onTime: number;
  readonly late: number;
  readonly missed: number;
  readonly cancelled: number;
}

/** Counts handovers whose day falls between `from` and `to`, both inclusive. Withdrawn entries are ignored. */
export function handoverSummary(entries: readonly Entry[], from: DateKey, to: DateKey): HandoverSummary {
  const summary = { total: 0, onTime: 0, late: 0, missed: 0, cancelled: 0 };
  for (const e of entries) {
    if (e.kind !== 'handover' || e.withdrawn) continue;
    const day = entryDay(e);
    if (day < from || day > to) continue;
    const s = stateOf(e);
    summary.total += 1;
    if (s === 'onTime') summary.onTime += 1;
    else if (s === 'late') summary.late += 1;
    else if (s === 'missed') summary.missed += 1;
    else if (s === 'cancelled') summary.cancelled += 1;
  }
  return summary;
}

/** "Last 30 days: 12 handovers, 9 on time, 2 late, 1 missed". Zero counts other than the total are left out. */
export function summaryWords(s: HandoverSummary): string {
  const parts = [`${s.total} ${s.total === 1 ? 'handover' : 'handovers'}`];
  if (s.onTime > 0) parts.push(`${s.onTime} on time`);
  if (s.late > 0) parts.push(`${s.late} late`);
  if (s.missed > 0) parts.push(`${s.missed} missed`);
  if (s.cancelled > 0) parts.push(`${s.cancelled} cancelled`);
  return `Last 30 days: ${parts.join(', ')}`;
}

export function sortNewestFirst(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : a.occurredAt > b.occurredAt ? -1 : b.seq - a.seq));
}

export function sortOldestFirst(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) => (a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : a.seq - b.seq));
}

const matches = (e: Entry, filter: TimelineFilter): boolean => {
  switch (filter) {
    case 'all': return true;
    case 'late': return e.kind === 'handover' && (e.outcome === 'LATE' || e.outcome === 'MISSED');
    case 'incidents': return e.kind === 'incident';
    case 'expenses': return e.kind === 'expense';
  }
};

/** Filters the log. Filtered views leave out withdrawn entries; the unfiltered log keeps them visible. */
export function filterEntries(entries: readonly Entry[], filter: TimelineFilter, day: DateKey | null): Entry[] {
  return entries.filter((e) => matches(e, filter) && (filter === 'all' || !e.withdrawn) && (day === null || entryDay(e) === day));
}

export type TimelineItem =
  | { readonly type: 'day'; readonly key: DateKey }
  | { readonly type: 'entry'; readonly entry: Entry };

/** Entries (already in display order) with a day heading before each new day. */
export function withDayHeadings(entries: readonly Entry[]): TimelineItem[] {
  const items: TimelineItem[] = [];
  let current = '';
  for (const entry of entries) {
    const key = entryDay(entry);
    if (key !== current) {
      items.push({ type: 'day', key });
      current = key;
    }
    items.push({ type: 'entry', entry });
  }
  return items;
}

/** "On time", "12 min late", "Missed", "Cancelled ahead". */
export function handoverLabel(h: HandoverEntry): string {
  if (h.outcome === 'LATE') return `${h.lateMinutes} min late`;
  return OUTCOME_LABELS[h.outcome];
}
