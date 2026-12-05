import { formatQuantity, plainMinor } from './money.ts';
import { lineTotal } from './totals.ts';
import { CATEGORY_LABELS, ROOM_KIND_LABELS, STATUS_LABELS, type Bid, type Tombstone } from './types.ts';
import { formatBidNumber } from './workflow.ts';

/** CSV cell with spreadsheet formula-injection protection (= + - @ tab and CR get a leading apostrophe). */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Bid number', 'Title', 'Client', 'Currency', 'Status', 'Room order', 'Room', 'Room type', 'Line order', 'Description', 'Category',
  'Quantity', 'Unit', 'Unit cost', 'Line total', 'Allowance', 'Selected item', 'Actual price', 'Selected on', 'Over allowance by',
] as const;

const blank = (): string[] => CSV_HEADER.map(() => '');

function head(bid: Bid): string[] {
  const row = blank();
  row[0] = formatBidNumber(bid.number);
  row[1] = bid.title;
  row[2] = bid.client;
  row[3] = bid.currency;
  row[4] = STATUS_LABELS[bid.status];
  return row;
}

/** One row per line. Amounts are unsigned plain decimals, so no cell starts with a minus sign. */
function bidRows(bid: Bid): string[][] {
  const rows = bid.rooms.flatMap((room, ri) => room.lines.map((l, li) => {
    const row = head(bid);
    row[5] = String(ri + 1);
    row[6] = room.name;
    row[7] = ROOM_KIND_LABELS[room.kind];
    row[8] = String(li + 1);
    row[9] = l.description;
    row[10] = CATEGORY_LABELS[l.category];
    row[11] = formatQuantity(l.qtyHundredths);
    row[12] = l.unit;
    row[13] = plainMinor(l.unitCostMinor);
    row[14] = plainMinor(lineTotal(l));
    if (l.allowanceMinor !== null) row[15] = plainMinor(l.allowanceMinor);
    if (l.selection && l.allowanceMinor !== null) {
      row[16] = l.selection.item;
      row[17] = plainMinor(l.selection.actualMinor);
      row[18] = l.selection.selectedOn;
      row[19] = plainMinor(Math.max(0, l.selection.actualMinor - l.allowanceMinor));
    }
    return row;
  }));
  return rows.length ? rows : [head(bid)];
}

function deletedRow(t: Tombstone): string[] {
  const row = blank();
  row[0] = formatBidNumber(t.number);
  row[4] = 'DELETED DRAFT';
  row[18] = t.deletedOn;
  return row;
}

export function toCSV(bids: readonly Bid[], tombstones: readonly Tombstone[]): string {
  const items = [
    ...bids.map((b) => ({ number: b.number, rows: bidRows(b) })),
    ...tombstones.map((t) => ({ number: t.number, rows: [deletedRow(t)] })),
  ].sort((a, b) => a.number - b.number);
  const rows: string[][] = [[...CSV_HEADER], ...items.flatMap((i) => i.rows)];
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
