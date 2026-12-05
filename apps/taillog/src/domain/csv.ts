import { formatTenths } from './hours.ts';
import { dueLines, type ItemDue } from './due.ts';
import { sortLog } from './logging.ts';
import { csvRows } from './text.ts';
import type { Aircraft, LogEntry, MaintItem } from './types.ts';

export const LOG_CSV_HEADER = ['Tail', 'Date', 'Tach (hr)', 'Entry', 'Performed by', 'Certificate number', 'Items satisfied', 'Parts and notes'] as const;
export const ITEMS_CSV_HEADER = [
  'Tail', 'Item', 'Interval (hr)', 'Interval (months)', 'End of month', 'Last done date', 'Last done tach (hr)',
  'Next due tach (hr)', 'Next due date', 'Status', 'Remaining',
] as const;

const STATUS_CSV = { overdue: 'Overdue', soon: 'Due soon', ok: 'OK', unset: 'Not set' } as const;

/** The owner's personal maintenance record as a spreadsheet, oldest first. Formula-injection safe. */
export function logToCSV(aircraft: readonly Aircraft[], items: readonly MaintItem[], entries: readonly LogEntry[]): string {
  const tailOf = new Map(aircraft.map((a) => [a.id, a.tail]));
  const itemName = new Map(items.map((i) => [i.id, i.name]));
  const rows: string[][] = [[...LOG_CSV_HEADER]];
  for (const e of sortLog(entries).reverse()) {
    const tail = tailOf.get(e.aircraftId);
    if (tail === undefined) continue;
    rows.push([
      tail, e.date, formatTenths(e.tachTenths), e.description, e.performedBy, e.certNumber,
      e.itemIds.map((id) => itemName.get(id) ?? '').filter(Boolean).join('; '), e.notes,
    ]);
  }
  return csvRows(rows);
}

/** Items with their computed due values. `dues` come from `dueForAircraft`. */
export function itemsToCSV(aircraft: readonly Aircraft[], dues: readonly ItemDue[]): string {
  const tailOf = new Map(aircraft.map((a) => [a.id, a.tail]));
  const rows: string[][] = [[...ITEMS_CSV_HEADER]];
  for (const d of dues) {
    const tail = tailOf.get(d.item.aircraftId);
    if (tail === undefined) continue;
    const i = d.item;
    rows.push([
      tail, i.name,
      i.intervalTenths === null ? '' : formatTenths(i.intervalTenths),
      i.intervalMonths === null ? '' : String(i.intervalMonths),
      i.intervalMonths === null ? '' : i.endOfMonth ? 'Yes' : 'No',
      i.lastDoneDate ?? '',
      i.lastDoneTenths === null ? '' : formatTenths(i.lastDoneTenths),
      d.hours ? formatTenths(d.hours.dueTenths) : '',
      d.date ? d.date.dueDate : '',
      STATUS_CSV[d.status],
      dueLines(d).join(' / '),
    ]);
  }
  return csvRows(rows);
}
