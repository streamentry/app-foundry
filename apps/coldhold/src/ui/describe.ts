import { BOARD_WORDS, type UnitRow } from '../domain/board.ts';
import { formatClock } from '../domain/dates.ts';
import { STATUS_WORDS } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import { sayTemp, showTemp } from './numbers.ts';
import { describeLimits, KIND_LABELS } from '../domain/units.ts';

/** One spoken sentence for a board row, so screen readers get reading, limits and status in words. */
export function describeRow(row: UnitRow, scale: TempScale): string {
  const { unit, last, status } = row;
  const limits = describeLimits(unit, (t) => sayTemp(t, scale));
  const reading = last
    ? `Last reading ${sayTemp(last.tenths, scale)} at ${formatClock(last.takenAt)} by ${last.initials}, ${STATUS_WORDS[last.status]}.`
    : 'No reading yet.';
  const due = row.dueAt !== null && status !== 'out' ? ` Next check ${formatClock(row.dueAt)}.` : '';
  const action = status === 'noLimits' ? ' Double tap to set limits.' : ' Double tap to record a reading.';
  return `${unit.name}, ${KIND_LABELS[unit.kind]} unit. Status ${BOARD_WORDS[status]}. ${reading} Limits: ${limits}.${due}${action}`;
}

/** Short caption under the scale: the limits in the user's scale. */
export function limitsCaption(row: UnitRow, scale: TempScale): string {
  return describeLimits(row.unit, (t) => showTemp(t, scale));
}
