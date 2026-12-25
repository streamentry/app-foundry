import { byValue, byWeight, underBreakEven, type Method } from './costs.ts';
import { figures, perUnit, shareOf } from './figures.ts';
import { withUnit, writeMoney, writePercent, writeWeight } from './typed.ts';
import { KINDS, type LineKind, type Said, type Test } from './types.ts';
import { WHY } from './why.ts';

const HEADS: Readonly<Record<LineKind, string>> = {
  cut: 'CUTS',
  byproduct: 'BY-PRODUCTS',
  waste: 'WASTE',
};
const WIDEST_NAME = 26;
const FIGURE = 9;

/** One test as plain text whose columns line up in any fixed-width face. */
export function sheetOf(test: Test, method: Method): string {
  const f = figures(test);
  const { unit, money } = test;
  const rest = f.over ? 'Too much' : test.status === 'closed' ? 'Loss' : 'Still on the block';
  const names = ['Weight in', rest, ...test.lines.map((l) => l.name.trim())];
  const wide = Math.max(...names.map((n) => (n.length > WIDEST_NAME ? 0 : n.length)));
  const row = (name: string, weight: number, end = ''): string[] => {
    const figure = `${writeWeight(weight, unit).padStart(FIGURE)} ${unit}`;
    const share = writePercent(shareOf(weight, test.weight)).padStart(8);
    const tail = `${figure}${share}${end}`;
    return name.length > wide
      ? [name, `${' '.repeat(wide)} ${tail}`]
      : [`${name.padEnd(wide)} ${tail}`];
  };
  const lines = KINDS.flatMap((kind) => {
    const of = test.lines.filter((l) => l.kind === kind);
    if (of.length === 0) return [];
    const priced = (price: number | null): string =>
      kind === 'waste' ? '' : `  ${price === null ? 'no price' : writeMoney(price, money)}`;
    return ['', HEADS[kind], ...of.flatMap((l) => row(l.name.trim(), l.weight, priced(l.price)))];
  });
  const each = (minor: number): string => `${writeMoney(minor, money)} per ${unit}`;
  const tell = <T>(s: Said<T>, words: (value: T) => string): string =>
    s.ok ? words(s.value) : WHY[s.why];
  const cost =
    method === 'weight'
      ? tell(
          byWeight(test),
          (w) =>
            `Spread by weight: ${writeMoney(w.netCost, money)} net, cuts cost ${each(w.perUnit)}`,
        )
      : tell(
          byValue(test),
          (v) =>
            `Spread by value: sells for ${writeMoney(v.sales, money)}, one margin of ${writePercent(v.margin)}`,
        );
  const low = underBreakEven(test, method).map(
    ({ line, breakEven }) =>
      `Under break-even: ${line.name.trim()} at ${writeMoney(line.price ?? 0, money)}, needs ${each(breakEven)}`,
  );
  return [
    test.item.trim(),
    [test.supplier.trim(), test.date].filter((t) => t !== '').join(', '),
    '',
    ...row('Weight in', test.weight),
    `Cost ${writeMoney(test.cost, money)} (${each(perUnit(test.cost, test.weight, unit))})`,
    ...lines,
    '',
    ...row(rest, Math.abs(f.left)),
    ...(f.over ? [`${withUnit(-f.left, unit)} more weighed out than came in`] : []),
    '',
    tell(f.yield, (y) => `Cuts ${writePercent(y)}`),
    ...(f.used.ok ? [`Cuts and by-products ${writePercent(f.used.value)}`] : []),
    ...(f.costPerCut.ok ? [`Cost ${each(f.costPerCut.value)} of cut, before by-products`] : []),
    cost,
    ...low,
    ...(test.note.trim() === '' ? [] : ['', test.note.trim()]),
    '',
  ]
    .map((r) => r.trimEnd())
    .join('\n');
}
