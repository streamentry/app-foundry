import { divide, GRAMS } from './exact.ts';
import { nameKey } from './names.ts';
import {
  said,
  unsaid,
  type Line,
  type LineKind,
  type Said,
  type Test,
  type Unit,
} from './types.ts';

/** What the lines of a ticket come to. */
export type Figures = {
  readonly out: number;
  /** Weight in less weight out. Below zero when more was weighed out than came in. */
  readonly left: number;
  readonly over: boolean;
  /** What was left when the test was closed: drip, sawdust, error. Null while it is open. */
  readonly loss: number | null;
  readonly grams: Readonly<Record<LineKind, number>>;
  /** Cuts, and by-products that are sold for something. */
  readonly saleable: number;
  /** Saleable weight over weight in, in tenths of a percent. */
  readonly yield: Said<number>;
  /** What the lines fetch at their shelf prices, in minor units. */
  readonly sales: number;
  readonly costPerSaleable: Said<number>;
};

const weigh = (lines: readonly Line[]): number => lines.reduce((sum, l) => sum + l.grams, 0);

export const isSaleable = (l: Line): boolean =>
  l.kind === 'cut' || (l.kind === 'byproduct' && (l.price ?? 0) > 0);

/** Price times grams, summed. Still has to be divided by the grams in a unit. */
export const worth = (lines: readonly Line[]): bigint =>
  lines.reduce((sum, l) => sum + BigInt(l.price ?? 0) * BigInt(l.grams), 0n);

/** An amount spread over a weight, per kg or lb. */
export const perUnit = (minor: number, grams: number, unit: Unit): number =>
  divide(BigInt(minor) * GRAMS[unit].n, BigInt(grams) * GRAMS[unit].d);
/** The other way round: a total from an amount per kg or lb. */
export const inTotal = (minorPerUnit: number, grams: number, unit: Unit): number =>
  divide(BigInt(minorPerUnit) * BigInt(grams) * GRAMS[unit].d, GRAMS[unit].n);

/** Part of the weight in, in tenths of a percent. */
export const shareOf = (grams: number, whole: number): number =>
  divide(BigInt(grams) * 1000n, BigInt(whole));

export function costPerSaleable(test: Test, unit: Unit = test.unit): Said<number> {
  if (test.lines.length === 0) return unsaid('nothing-weighed');
  const saleable = weigh(test.lines.filter(isSaleable));
  return saleable === 0 ? unsaid('no-cuts') : said(perUnit(test.cost, saleable, unit));
}

export function figures(test: Test): Figures {
  const { lines } = test;
  const of = (kind: LineKind): number => weigh(lines.filter((l) => l.kind === kind));
  const out = weigh(lines);
  const left = test.grams - out;
  const saleable = weigh(lines.filter(isSaleable));
  return {
    out,
    left,
    over: left < 0,
    loss: test.status === 'closed' ? left : null,
    grams: { cut: of('cut'), byproduct: of('byproduct'), waste: of('waste') },
    saleable,
    yield: lines.length === 0 ? unsaid('nothing-weighed') : said(shareOf(saleable, test.grams)),
    sales: divide(worth(lines) * GRAMS[test.unit].d, GRAMS[test.unit].n),
    costPerSaleable: costPerSaleable(test),
  };
}

/** Several tubs of one cut become one line. The first tub gives the name and the id. */
export function merged(test: Test): Test {
  const lines: Line[] = [];
  for (const l of test.lines) {
    const at = lines.findIndex(
      (m) => m.kind === l.kind && m.price === l.price && nameKey(m.name) === nameKey(l.name),
    );
    const same = lines[at];
    if (same) lines[at] = { ...same, grams: same.grams + l.grams };
    else lines.push(l);
  }
  return { ...test, lines };
}
