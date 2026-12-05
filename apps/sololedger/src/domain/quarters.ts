import { assertDateKey, lastDayOfMonth, monthStartKey, newId, yearMonth, type DateKey } from './dates.ts';
import { cleanText } from './text.ts';
import type { QuarterEvent } from './types.ts';

/** Quarters begin on the first day of the fiscal start month and run three calendar months each. Keyed by start date. */

export function assertFiscalStart(month: number): number {
  if (!Number.isSafeInteger(month) || month < 1 || month > 12) throw new RangeError('Choose a start month from January to December');
  return month;
}

/** The first day of the quarter that holds `date`. */
export function quarterStartFor(date: DateKey, fiscalStartMonth: number): DateKey {
  const { year, month } = yearMonth(date);
  const offset = (month - assertFiscalStart(fiscalStartMonth) + 12) % 12;
  return monthStartKey(year, month - (offset % 3));
}

/** The last day of the quarter that starts on `start`. */
export function quarterEnd(start: DateKey): DateKey {
  const { year, month } = yearMonth(start);
  const total = year * 12 + (month - 1) + 2;
  return lastDayOfMonth(Math.floor(total / 12), (total % 12) + 1);
}

/** The start of the quarter `steps` quarters after (or before, if negative) `start`. */
export function shiftQuarter(start: DateKey, steps: number): DateKey {
  const { year, month } = yearMonth(start);
  return monthStartKey(year, month + 3 * steps);
}

export function isQuarterStart(key: string, fiscalStartMonth: number): boolean {
  try {
    assertDateKey(key);
    return key.endsWith('-01') && quarterStartFor(key, fiscalStartMonth) === key;
  } catch {
    return false;
  }
}

/** "Q2 2026" for a calendar year, or "FY2026 Q1" when the fiscal year starts in another month (named for the year it starts in). */
export function quarterLabel(start: DateKey, fiscalStartMonth: number): string {
  const { year, month } = yearMonth(start);
  const q = Math.floor(((month - fiscalStartMonth + 12) % 12) / 3) + 1;
  if (fiscalStartMonth === 1) return `Q${q} ${year}`;
  const fiscalYear = month >= fiscalStartMonth ? year : year - 1;
  return `FY${fiscalYear} Q${q}`;
}

export type QuarterStatus = 'open' | 'closed';

/** The latest event decides: closed after a close, open after a reopen or when there is no event. */
export function quarterStatus(events: readonly QuarterEvent[], start: DateKey): QuarterStatus {
  let status: QuarterStatus = 'open';
  for (const e of events) if (e.quarterStart === start) status = e.kind === 'closed' ? 'closed' : 'open';
  return status;
}

export function closedQuarterStarts(events: readonly QuarterEvent[]): ReadonlySet<string> {
  const closed = new Set<string>();
  for (const e of events) {
    if (e.kind === 'closed') closed.add(e.quarterStart);
    else closed.delete(e.quarterStart);
  }
  return closed;
}

export function isDateLocked(date: DateKey, fiscalStartMonth: number, events: readonly QuarterEvent[]): boolean {
  return closedQuarterStarts(events).has(quarterStartFor(date, fiscalStartMonth));
}

/** Throws if the date falls in a closed quarter. Corrections go in as new adjusting lines in an open quarter. */
export function assertDateOpen(date: DateKey, fiscalStartMonth: number, events: readonly QuarterEvent[]): void {
  if (isDateLocked(date, fiscalStartMonth, events)) {
    throw new RangeError('That date is in a closed quarter. Add an adjusting entry dated in an open quarter, or reopen the quarter.');
  }
}

interface QuarterContext { readonly events: readonly QuarterEvent[]; readonly fiscalStartMonth: number; readonly today: DateKey }

/** Marks a finished quarter as closed. Only a quarter that has ended and is open can be closed. */
export function closeQuarter(start: DateKey, ctx: QuarterContext, id: string = newId('qe')): QuarterEvent {
  assertDateKey(ctx.today);
  if (!isQuarterStart(start, ctx.fiscalStartMonth)) throw new RangeError('That is not the start of a quarter');
  if (quarterStatus(ctx.events, start) !== 'open') throw new RangeError('That quarter is already closed');
  if (quarterEnd(start) >= ctx.today) throw new RangeError('A quarter can be closed after its last day has passed');
  return { id, quarterStart: start, kind: 'closed', on: ctx.today, reason: '' };
}

/** Reopens a closed quarter. A reason is required and the event stays on record. */
export function reopenQuarter(start: DateKey, reason: string, ctx: QuarterContext, id: string = newId('qe')): QuarterEvent {
  assertDateKey(ctx.today);
  if (quarterStatus(ctx.events, start) !== 'closed') throw new RangeError('That quarter is not closed');
  return { id, quarterStart: start, kind: 'reopened', on: ctx.today, reason: cleanText(reason, 'Reason', { required: true, max: 200 }) };
}
