import { formatMinutes, formatQuantity, formatRatePercent, plainMinor } from './money.ts';
import { formatNumber, vehicleLabel } from './inspection.ts';
import { lineTotalMinor } from './lines.ts';
import { DECISION_WORDS, GRADE_WORDS, KIND_LABELS, METHOD_LABELS, STATUS_WORDS, type EstimateLine, type Inspection, type Item, type Tombstone } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection (= + - @ tab and CR get a leading apostrophe). */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Number', 'Status', 'Inspected', 'Currency', 'Customer', 'Phone', 'Vehicle', 'Plate', 'VIN', 'Odometer', 'Odometer unit',
  'System', 'Grade', 'System note', 'Line', 'Kind', 'Hours', 'Rate per hour', 'Quantity', 'Unit cost', 'Markup %',
  'Line total', 'Tax rate %', 'Decision', 'Decided by', 'Decided on', 'Method', 'Decision note',
] as const;

const BLANK_LINE_COLUMNS = 14;

function head(i: Inspection): string[] {
  return [
    formatNumber(i.number), STATUS_WORDS[i.status], i.inspectedOn, i.currency, i.customerName, i.phone, vehicleLabel(i), i.plate, i.vin,
    i.odometer === null ? '' : String(i.odometer), i.odometer === null ? '' : i.odometerUnit,
  ];
}

function itemCells(item: Item | undefined): string[] {
  return item ? [item.name, GRADE_WORDS[item.grade], item.note] : ['', '', ''];
}

/** Amounts are unsigned magnitudes, so no cell starts with a minus sign. */
function lineCells(i: Inspection, l: EstimateLine): string[] {
  const labor = l.kind === 'labor';
  return [
    l.description, KIND_LABELS[l.kind], labor ? formatMinutes(l.minutes) : '', labor ? plainMinor(l.rateMinor) : '',
    labor ? '' : formatQuantity(l.qtyHundredths), labor ? '' : plainMinor(l.unitMinor), l.kind === 'part' ? formatRatePercent(l.markupBps) : '',
    plainMinor(lineTotalMinor(l)), formatRatePercent(i.taxBps), DECISION_WORDS[l.decision], l.record?.name ?? '', l.record?.date ?? '',
    l.record ? METHOD_LABELS[l.record.method] : '', l.record?.note ?? '',
  ];
}

function rowsFor(i: Inspection, items: readonly Item[], lines: readonly EstimateLine[]): string[][] {
  const mine = items.filter((it) => it.inspectionId === i.id).sort((a, b) => a.position - b.position);
  const rows: string[][] = [];
  for (const item of mine) {
    const own = lines.filter((l) => l.itemId === item.id).sort((a, b) => a.position - b.position);
    if (own.length === 0) rows.push([...head(i), ...itemCells(item), ...Array<string>(BLANK_LINE_COLUMNS).fill('')]);
    for (const l of own) rows.push([...head(i), ...itemCells(item), ...lineCells(i, l)]);
  }
  for (const l of lines.filter((x) => x.inspectionId === i.id && x.itemId === null).sort((a, b) => a.position - b.position)) {
    rows.push([...head(i), ...itemCells(undefined), ...lineCells(i, l)]);
  }
  if (rows.length === 0) rows.push([...head(i), ...itemCells(undefined), ...Array<string>(BLANK_LINE_COLUMNS).fill('')]);
  return rows;
}

function deletedRow(t: Tombstone): string[] {
  const row = CSV_HEADER.map(() => '');
  row[0] = formatNumber(t.number);
  row[1] = 'DELETED';
  row[2] = t.deletedOn;
  return row;
}

export function toCSV(
  inspections: readonly Inspection[], items: readonly Item[], lines: readonly EstimateLine[], tombstones: readonly Tombstone[],
): string {
  const rows: string[][] = [[...CSV_HEADER]];
  const all = [
    ...inspections.map((i) => ({ number: i.number, rows: rowsFor(i, items, lines) })),
    ...tombstones.map((t) => ({ number: t.number, rows: [deletedRow(t)] })),
  ].sort((a, b) => a.number - b.number);
  for (const entry of all) rows.push(...entry.rows);
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
