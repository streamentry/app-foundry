import { quarterStartFor } from './quarters.ts';
import { formatRatePercent, plainMinor } from './money.ts';
import { formatEntryRef } from './entries.ts';
import { amountsOf } from './tax.ts';
import { sortForTape } from './totals.ts';
import { KIND_LABELS, STATUS_LABELS, TAX_MODE_LABELS, type Category, type Entry } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

/** Column order of the export. Amounts are plain 0.00 text and never negative: money in and money out are separate columns. */
export const CSV_HEADER = [
  'Ref', 'Date', 'Quarter start', 'Kind', 'Status', 'Description', 'Category', 'Payment method', 'Amount entered', 'Amount type',
  'Tax rate %', 'Net', 'Tax', 'Gross', 'Money in', 'Money out', 'Adjusts', 'Void reason', 'Note',
] as const;

export interface CsvData {
  readonly fiscalStartMonth: number;
  readonly categories: readonly Category[];
  readonly entries: readonly Entry[];
}

function entryRow(e: Entry, names: ReadonlyMap<string, string>, refs: ReadonlyMap<string, number>, fiscalStartMonth: number): string[] {
  const a = amountsOf(e);
  const adjusted = e.adjustsId === null ? undefined : refs.get(e.adjustsId);
  return [
    formatEntryRef(e.number), e.date, quarterStartFor(e.date, fiscalStartMonth), KIND_LABELS[e.kind], STATUS_LABELS[e.status], e.description,
    names.get(e.categoryId) ?? '', e.method, plainMinor(e.amountMinor), TAX_MODE_LABELS[e.taxMode], formatRatePercent(e.taxBps), plainMinor(a.netMinor),
    plainMinor(a.taxMinor), plainMinor(a.grossMinor), e.kind === 'income' ? plainMinor(a.grossMinor) : '', e.kind === 'expense' ? plainMinor(a.grossMinor) : '',
    adjusted === undefined ? '' : formatEntryRef(adjusted), e.voided?.reason ?? '', e.note,
  ];
}

/** One row per entry, voided entries included and marked, oldest first. */
export function toCSV(d: CsvData): string {
  const names = new Map(d.categories.map((c) => [c.id, c.name] as const));
  const refs = new Map(d.entries.map((e) => [e.id, e.number] as const));
  const rows = sortForTape(d.entries).map((e) => entryRow(e, names, refs, d.fiscalStartMonth));
  return [[...CSV_HEADER], ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
