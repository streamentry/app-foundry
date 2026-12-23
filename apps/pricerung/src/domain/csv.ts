import { dayKey } from './age.ts';
import { unitCost } from './compare.ts';
import { plainUnit } from './money.ts';
import { describePack } from './pack.ts';
import { UNITS } from './units.ts';
import type { Book } from './types.ts';

/** Quotes every cell and defuses text a spreadsheet would run as a formula. */
const cell = (v: string | number): string => {
  const s = String(v);
  const safe = typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** One row per current price, readable in any spreadsheet. */
export function toCSV(book: Book, currency: string, decimals: 0 | 2): string {
  const rows: (string | number)[][] = [['Item', 'Supplier', 'Pack', 'Case price', 'Currency', 'Usable %', 'Compared per', 'Cost per usable unit', 'Confirmed']];
  for (const item of book.items) {
    for (const q of item.quotes) {
      rows.push([
        item.name, q.supplier, describePack(q.pack), (q.priceMinor / 10 ** decimals).toFixed(decimals), currency, q.yieldPct,
        UNITS[item.basis].label, plainUnit(unitCost(q, item.basis), decimals), dayKey(q.at),
      ]);
    }
  }
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
