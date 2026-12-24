import { formatSkeins, freeOnLot, heldOnLot, metresFor, shoppingList } from './stash.ts';
import type { Lot, Stash } from './types.ts';

/**
 * A cell that a spreadsheet would run as a formula gets an apostrophe in front, and is then only text. Line breaks
 * before the formula do not hide it.
 */
const harmless = (value: string): string =>
  /^(?:[\t\r]|[\r\n]*[=+\-@\t])/.test(value) ? `'${value}` : value;

/** Shapes that spreadsheets turn into another number or a date: 0912, 1E5, 3.10, 3-12, 2026-01-02, MAR3, 18 digits. */
const REWRITTEN = [
  /^0\d/,
  /^\d{12,}$/,
  /^\d+\.\d*0$/,
  /^\d+(?:\.\d+)?e[+-]?\d+$/i,
  /^\d{1,4}[-/.]\d{1,2}(?:[-/.]\d{1,4})?$/,
  /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[- /]?\d{1,4}$/i,
  /^\d{1,2}[- /]?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i,
];
/** A dye lot is a name, also when it looks like a number. */
function label(dyeLot: string): string {
  const text = dyeLot.trim();
  return REWRITTEN.some((shape) => shape.test(text)) ? `'${text}` : text;
}

/** RFC 4180: quoted when it holds a comma, a quote or a line break; quotes are doubled. */
function cell(value: string): string {
  const safe = harmless(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
const table = (rows: readonly (readonly string[])[]): string =>
  rows.map((row) => `${row.map(cell).join(',')}\r\n`).join('');

const byName = <T extends { name: string; id: string }>(a: T, b: T): number =>
  a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1);

/** One row per lot. A yarn without a lot has one row with an empty lot, so that no yarn is missing. */
export function stashCsv(stash: Stash): string {
  const rows: string[][] = [
    ['Yarn', 'Color', 'Dye lot', 'On hand', 'Held', 'Free', 'Place', 'Meters on hand'],
  ];
  const lotsByYarn = new Map<string, Lot[]>();
  for (const l of stash.lots) lotsByYarn.set(l.yarnId, [...(lotsByYarn.get(l.yarnId) ?? []), l]);
  for (const y of [...stash.yarns].sort(byName)) {
    const lots = [...(lotsByYarn.get(y.id) ?? [])].sort((a, b) => a.createdAt - b.createdAt);
    if (lots.length === 0) rows.push([y.name, y.colour, '', '0', '0', '0', y.place, '']);
    for (const l of lots) {
      const metres = metresFor(l.onHand, y.metresPerSkein);
      rows.push([
        y.name,
        y.colour,
        label(l.dyeLot),
        formatSkeins(l.onHand),
        formatSkeins(heldOnLot(stash, l.id)),
        formatSkeins(freeOnLot(stash, l)),
        y.place,
        metres === null ? '' : String(metres),
      ]);
    }
  }
  return table(rows);
}

/** What to buy, in the order of the list on screen. */
export function shoppingCsv(stash: Stash): string {
  const yarns = new Map(stash.yarns.map((y) => [y.id, y]));
  const projects = new Map(stash.projects.map((p) => [p.id, p]));
  const rows = shoppingList(stash).map((line) => [
    projects.get(line.projectId)?.name ?? '',
    yarns.get(line.yarnId)?.name ?? '',
    yarns.get(line.yarnId)?.colour ?? '',
    label(line.matchDyeLot ?? ''),
    line.buySameLot === null ? '' : String(line.buySameLot),
    String(line.buyNewLot),
  ]);
  return table([
    [
      'Project',
      'Yarn',
      'Color',
      'Dye lot to match',
      'Skeins of that lot',
      'Or skeins from a new lot',
    ],
    ...rows,
  ]);
}
