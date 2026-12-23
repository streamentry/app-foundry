/**
 * Calendar dates as local "YYYY-MM-DD" keys, plus clock helpers for readings stored as epoch milliseconds.
 * Day arithmetic is done on UTC day numbers so daylight-saving transitions never add or lose a day.
 */

import { UserError } from './messages.ts';

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new UserError('err.date');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new UserError('err.date');
  }
  return value;
}

/** The device-local calendar date of a moment. */
export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parts(key: DateKey): [number, number, number] {
  assertDateKey(key);
  return key.split('-').map(Number) as [number, number, number];
}

/** Local noon on that date, so pickers never slip across midnight. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = parts(key);
  return new Date(y, m - 1, d, 12);
}

function utcDay(key: DateKey): number {
  const [y, m, d] = parts(key);
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = new Date(utcDay(key) + days * 86_400_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Local midnight at the start of the date, in epoch milliseconds. */
export function dayStartMs(key: DateKey): number {
  const [y, m, d] = parts(key);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

/** Local midnight at the end of the date (the start of the next day), exclusive upper bound. */
export function dayEndMs(key: DateKey): number {
  const [y, m, d] = parts(key);
  return new Date(y, m - 1, d + 1, 0, 0, 0, 0).getTime();
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Local 24-hour clock time, "08:05". */
export function formatClock(ms: number): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Device-local date and clock of a moment, "2026-12-04 08:05". */
export function formatStamp(ms: number): string {
  return `${dateKey(new Date(ms))} ${formatClock(ms)}`;
}

export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
/** Earliest and latest moments a stored reading may have (guards against corrupt files). */
export const MIN_MOMENT_MS = Date.UTC(2000, 0, 1);
export const MAX_MOMENT_MS = Date.UTC(2200, 0, 1);
