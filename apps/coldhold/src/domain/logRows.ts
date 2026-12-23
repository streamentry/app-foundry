import type { DayGroup } from './log.ts';
import type { DateKey } from './dates.ts';
import { isOut, type Reading } from './readings.ts';

export const LOG_FILTERS = ['all', 'out', 'open'] as const;
/** Everything, only readings out of range, or only those with no recheck yet. */
export type LogFilter = (typeof LOG_FILTERS)[number];

export type LogRow =
  | { readonly type: 'day'; readonly key: string; readonly date: DateKey; readonly readings: number; readonly out: number; readonly ticks: number }
  | { readonly type: 'reading'; readonly key: string; readonly reading: Reading; readonly first: boolean; readonly last: boolean };

/** Flattens day groups into list rows, so a long log renders one line at a time. Days with nothing to show are dropped. */
export function logRows(days: readonly DayGroup[], filter: LogFilter, rechecks: ReadonlyMap<string, Reading>): LogRow[] {
  return days.flatMap((day): LogRow[] => {
    const shown = day.readings.filter((r) => filter === 'all' || (isOut(r.status) && (filter === 'out' || !rechecks.has(r.id))));
    if (shown.length === 0 && (filter !== 'all' || day.ticks.length === 0)) return [];
    return [
      { type: 'day', key: day.date, date: day.date, readings: day.readings.length, out: day.outCount, ticks: day.ticks.length },
      ...shown.map((reading, i): LogRow => ({ type: 'reading', key: reading.id, reading, first: i === 0, last: i === shown.length - 1 })),
    ];
  });
}
