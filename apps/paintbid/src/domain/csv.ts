import { areaText } from './explain.ts';
import { formatRatePercent, plainMinor } from './money.ts';
import { quotePaintableH, quoteTotals } from './pricing.ts';
import { METHOD_LABELS, STATUS_LABELS, type Quote, type Tombstone } from './types.ts';
import { formatQuoteNumber, quoteLabel } from './workflow.ts';

/** CSV cell with spreadsheet formula-injection protection (= + - @ tab and CR get a leading apostrophe). */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Quote', 'Status', 'Customer', 'Phone', 'Job address', 'Currency', 'Unit', 'Rooms', 'Paintable area', 'Rooms subtotal',
  'Materials', 'Discount', 'Tax rate %', 'Tax', 'Total', 'Created', 'Sent', 'Accepted by', 'Accepted on', 'Acceptance method',
  'Acceptance note', 'Declined on', 'Decline note', 'Voided on', 'Void reason',
] as const;

function quoteRow(q: Quote): string[] {
  const t = quoteTotals(q);
  return [
    quoteLabel(q), STATUS_LABELS[q.status], q.customerName, q.phone, q.address, q.currency, q.unit, String(q.rooms.length),
    areaText(quotePaintableH(q), q.unit), plainMinor(t.roomsMinor), plainMinor(t.materialsMinor), plainMinor(t.discountMinor),
    formatRatePercent(q.taxBps), plainMinor(t.taxMinor), plainMinor(t.totalMinor), q.createdOn, q.sentOn ?? '',
    q.acceptance?.name ?? '', q.acceptance?.acceptedOn ?? '', q.acceptance ? METHOD_LABELS[q.acceptance.method] : '',
    q.acceptance?.note ?? '', q.decline?.declinedOn ?? '', q.decline?.note ?? '', q.voided?.voidedOn ?? '', q.voided?.reason ?? '',
  ];
}

function deletedRow(prefix: string, t: Tombstone): string[] {
  const row: string[] = CSV_HEADER.map(() => '');
  row[0] = formatQuoteNumber(prefix, t.number);
  row[1] = 'DELETED DRAFT';
  row[15] = t.deletedOn;
  return row;
}

/** Quotes and deleted-draft numbers in number order. Amounts are unsigned so no cell starts with a minus. */
export function toCSV(quotes: readonly Quote[], tombstones: readonly Tombstone[], prefix: string): string {
  const entries = [
    ...quotes.map((q) => ({ number: q.number, row: quoteRow(q) })),
    ...tombstones.map((t) => ({ number: t.number, row: deletedRow(prefix, t) })),
  ].sort((a, b) => a.number - b.number);
  const rows = [[...CSV_HEADER], ...entries.map((e) => e.row)];
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
