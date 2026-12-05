import { formatStamp, formatClock, dateKey } from './dates.ts';
import { type Reading, STATUS_WORDS } from './readings.ts';
import { cToF, formatTenths } from './temperature.ts';
import { KIND_LABELS, type HoldUnit } from './units.ts';

/**
 * CSV text cell with spreadsheet formula-injection protection: a cell that starts with = + - @ tab or
 * carriage return is prefixed with an apostrophe so a spreadsheet shows it as text instead of running it.
 */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

/**
 * Numeric cell built only from an integer we format ourselves, never from user text. A leading minus here is a
 * real negative temperature, so it is deliberately not treated as a formula.
 */
export function csvTenths(tenths: number | null): string {
  return tenths === null ? '' : formatTenths(tenths);
}

export const CSV_HEADER = [
  'Date', 'Time', 'Unit', 'Type', 'Reading °C', 'Reading °F', 'Limit min °C', 'Limit max °C', 'Status',
  'Corrective action', 'Note', 'Initials', 'Recheck of',
] as const;

/** One row per reading, oldest first, with the band that applied when the reading was taken. */
export function readingsToCSV(units: readonly HoldUnit[], readings: readonly Reading[]): string {
  const unitById = new Map(units.map((u) => [u.id, u]));
  const readingById = new Map(readings.map((r) => [r.id, r]));
  const rows: string[][] = [[...CSV_HEADER]];
  const sorted = [...readings].sort((a, b) => a.takenAt - b.takenAt || a.id.localeCompare(b.id));
  for (const r of sorted) {
    const unit = unitById.get(r.unitId);
    const origin = r.recheckOf ? readingById.get(r.recheckOf) : undefined;
    rows.push([
      dateKey(new Date(r.takenAt)), formatClock(r.takenAt), csvCell(unit?.name ?? ''), unit ? KIND_LABELS[unit.kind] : '',
      csvTenths(r.tenths), csvTenths(cToF(r.tenths)), csvTenths(r.bandMin), csvTenths(r.bandMax), STATUS_WORDS[r.status],
      csvCell(r.action), csvCell(r.note), csvCell(r.initials), origin ? formatStamp(origin.takenAt) : '',
    ]);
  }
  return rows.map((row) => row.join(',')).join('\r\n') + '\r\n';
}
