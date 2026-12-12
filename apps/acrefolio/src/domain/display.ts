/**
 * Display helpers for Acrefolio: spoken dates for screen readers and the due-progress fraction.
 * Pure functions only; no React or device imports.
 *
 * Date arithmetic mirrors property.ts. It is repeated here because the node test runner loads
 * this file as-is (no extensionless import resolution), and property.ts is only type-imported.
 */

import type { DateKey } from './property';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

interface CalendarParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function parseDateKey(value: DateKey): CalendarParts {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2200 || probe.getUTCFullYear() !== year
    || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new RangeError('That date does not exist');
  }
  return { year, month, day };
}

function utcDayNumber(value: DateKey): number {
  const { year, month, day } = parseDateKey(value);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round(utcDayNumber(to) - utcDayNumber(from));
}

/** Reads a date aloud in full, e.g. '2029-12-04' becomes '4 December 2029'. */
export function spokenDate(key: DateKey): string {
  const { year, month, day } = parseDateKey(key);
  return `${day} ${MONTH_NAMES[month - 1] ?? ''} ${year}`;
}

/**
 * Fraction (0 to 1) of the service interval that has elapsed between the last service and the
 * due date. Null when either date is missing or the interval is not positive.
 */
export function dueProgress(lastDate: DateKey | null, due: DateKey | null, today: DateKey): number | null {
  if (lastDate === null || due === null) return null;
  const span = daysBetween(lastDate, due);
  if (span <= 0) return null;
  const elapsed = daysBetween(lastDate, today) / span;
  return Math.min(1, Math.max(0, elapsed));
}
