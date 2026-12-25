import { byValue, byWeight } from './costs.ts';
import { figures, shareOf } from './figures.ts';
import { nameKey } from './names.ts';
import { newestFirst } from './order.ts';
import { writeAmount, writeWeight } from './typed.ts';
import type { Line, Said, Test } from './types.ts';

const COLUMNS = [
  'Date',
  'Item',
  'Supplier',
  'Status',
  'Weight in',
  'Unit',
  'Cost',
  'Currency',
  'Left or loss',
  'Cuts %',
  'Cuts and by-products %',
  'Kind',
  'Line',
  'Weight',
  'Share %',
  'Shelf price',
  'Break-even by weight',
  'Break-even by value',
  'Note',
];

/** RFC 4180, and quoted for spreadsheets that split at a semicolon or a tab as well. */
const quoted = (text: string): string =>
  /[",;\t\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
/** Spreadsheets run a cell that begins like this, also after spaces and in the full-width forms. */
const FORMULA = /^\s*[=+\-@＝＋－＠]/;
const inert = (text: string): string => (FORMULA.test(text) ? `'${text}` : text);
/** Words somebody typed. Only the note may have line breaks. */
const words = (text: string): string => quoted(inert(text.replace(/\p{Cc}+/gu, ' ').trimEnd()));
const prose = (text: string): string =>
  quoted(inert(text.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n]+/gu, ' ')));
/** Numbers come from the app itself, so a minus in front is only a minus. */
const tenths = (n: number): string => writeAmount(n * 10, { symbol: '', decimals: 2 }).slice(0, -1);
const maybe = (s: Said<number>, write: (n: number) => string): string =>
  s.ok ? write(s.value) : '';

function rowsOf(test: Test): string[] {
  const { unit, money } = test;
  const f = figures(test);
  const w = byWeight(test);
  const v = byValue(test);
  const amount = (n: number): string => writeAmount(n, money);
  const breakEven = (l: Line): [string, string] => {
    const part = v.ok
      ? v.value.parts.find(
          (p) => p.line.kind === l.kind && nameKey(p.line.name) === nameKey(l.name),
        )
      : undefined;
    return [
      w.ok && l.kind === 'cut' ? amount(w.value.perUnit) : '',
      part ? amount(part.breakEven) : '',
    ];
  };
  const head = [
    test.date,
    words(test.item),
    words(test.supplier),
    test.status,
    writeWeight(test.weight, unit),
    unit,
    amount(test.cost),
    words(money.symbol),
    writeWeight(f.left, unit),
    maybe(f.yield, tenths),
    maybe(f.used, tenths),
  ];
  const lines =
    test.lines.length === 0
      ? [['', '', '', '', '', '', '']]
      : test.lines.map((l) => [
          l.kind === 'byproduct' ? 'by-product' : l.kind,
          words(l.name),
          writeWeight(l.weight, unit),
          tenths(shareOf(l.weight, test.weight)),
          l.price === null ? '' : amount(l.price),
          ...breakEven(l),
        ]);
  return lines.map((line) => [...head, ...line, prose(test.note)].join(','));
}

/** All tests, newest first, one row per line. A test without lines still has its row. */
export const csvOf = (tests: readonly Test[]): string =>
  [COLUMNS.join(','), ...newestFirst(tests).flatMap(rowsOf)].map((r) => `${r}\r\n`).join('');
