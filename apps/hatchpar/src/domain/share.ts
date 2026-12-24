import { amountText, clockText, withUnit } from './amount.ts';
import { dateText } from './dates.ts';
import { demandOf, newestFirst } from './demand.ts';
import { moreNeeded } from './truck.ts';
import type { Day, Truck } from './types.ts';

/** The prep list as plain text, for whoever is doing the prep. Plain spaces only: it is pasted into other apps. */
export function prepText(day: Day, today: string, h24: boolean): string {
  const lines = day.lines.filter((l) => l.make > 0).map((l) => {
    const more = moreNeeded(l);
    return `${l.done && more === 0 ? '[x]' : '[ ]'} ${l.name}: ${withUnit(l.make, l.unit)}${more > 0 ? ` made, ${withUnit(more, l.unit)} more needed` : ''}${l.have > 0 ? ` (have ${withUnit(l.have, l.unit)})` : ''}`;
  });
  const enough = day.lines.filter((l) => l.make === 0).map((l) => l.name);
  return [
    `Prep for ${day.pitchName}, ${dateText(day.date, today)}`,
    `${clockText(day.start, h24)} to ${clockText(day.end, h24)}, ${day.expected} customers expected`,
    '', ...lines, ...(enough.length > 0 ? ['', `Nothing to make: ${enough.join(', ')}`] : []),
  ].join('\n').replace(/\u00a0/g, ' ');
}

/** Quotes every cell and defuses text a spreadsheet would run as a formula. */
const cell = (v: string | number): string => {
  const s = String(v);
  const safe = typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** One row per item and finished day. */
export function toCSV(t: Truck): string {
  const rows: (string | number)[][] = [['Date', 'Pitch', 'Expected customers', 'Customers', 'Item', 'Unit', 'On hand', 'Made', 'Left over', 'Leftover', 'Sold out at', 'Estimated demand']];
  for (const day of t.days.filter((d) => d.closedAt !== null).sort((a, b) => newestFirst(b, a))) {
    for (const l of day.lines) {
      if (!l.out) continue;
      const asked = demandOf(day, l)?.asked;
      rows.push([
        day.date, day.pitchName, day.expected, day.actual ?? '', l.name, l.unit, amountText(l.have), amountText(l.done ? l.make : 0), amountText(l.out.left),
        l.out.left > 0 ? (l.out.kept ? 'kept' : 'binned') : '', l.out.soldAt === null ? '' : clockText(l.out.soldAt, true), asked === undefined ? '' : amountText(asked),
      ]);
    }
  }
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
