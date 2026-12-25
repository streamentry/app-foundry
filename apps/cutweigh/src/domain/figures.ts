import { divide, MASS, STEPS } from './exact.ts';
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
  readonly byKind: Readonly<Record<LineKind, number>>;
  /**
   * Cuts over weight in, in tenths of a percent. Weights only: what something is sold for does not change how much of
   * the piece it was.
   */
  readonly yield: Said<number>;
  /** Cuts and by-products over weight in. */
  readonly used: Said<number>;
  /** What the lines fetch at their shelf prices, in minor units. */
  readonly sales: number;
  /** Cost over the weight of the cuts, before anything is taken off for by-products. */
  readonly costPerCut: Said<number>;
};

const weigh = (lines: readonly Line[]): number => lines.reduce((sum, l) => sum + l.weight, 0);

/** Price times steps, summed. Still has to be divided by the steps in a unit. */
export const worth = (lines: readonly Line[]): bigint =>
  lines.reduce((sum, l) => sum + BigInt(l.price ?? 0) * BigInt(l.weight), 0n);

/** An amount spread over a weight, per kg or lb. */
export const perUnit = (minor: number, weight: number, unit: Unit): number =>
  divide(BigInt(minor) * STEPS[unit], BigInt(weight));
/** The other way round: a total from an amount per kg or lb. */
export const inTotal = (minorPerUnit: number, weight: number, unit: Unit): number =>
  divide(BigInt(minorPerUnit) * BigInt(weight), STEPS[unit]);

/** The same for a mass (see `MASS`), so that tests in both units can be put side by side. */
export const perUnitOfMass = (minor: number, mass: bigint, unit: Unit): number =>
  divide(BigInt(minor) * STEPS[unit] * MASS[unit], mass);
export const massOf = (weight: number, unit: Unit): bigint => BigInt(weight) * MASS[unit];

export const cutWeight = (test: Test): number => weigh(test.lines.filter((l) => l.kind === 'cut'));

/** Part of the weight in, in tenths of a percent. */
export const shareOf = (weight: number, whole: number): number =>
  divide(BigInt(weight) * 1000n, BigInt(whole));

export function costPerCut(test: Test, unit: Unit = test.unit): Said<number> {
  if (test.lines.length === 0) return unsaid('nothing-weighed');
  const cuts = cutWeight(test);
  return cuts === 0
    ? unsaid('no-cuts')
    : said(perUnitOfMass(test.cost, massOf(cuts, test.unit), unit));
}

export function figures(test: Test): Figures {
  const { lines } = test;
  const of = (kind: LineKind): number => weigh(lines.filter((l) => l.kind === kind));
  const out = weigh(lines);
  const left = test.weight - out;
  const byKind = { cut: of('cut'), byproduct: of('byproduct'), waste: of('waste') };
  const share = (part: number): Said<number> =>
    lines.length === 0 ? unsaid('nothing-weighed') : said(shareOf(part, test.weight));
  return {
    out,
    left,
    over: left < 0,
    loss: test.status === 'closed' ? left : null,
    byKind,
    yield: share(byKind.cut),
    used: share(byKind.cut + byKind.byproduct),
    sales: divide(worth(lines), STEPS[test.unit]),
    costPerCut: costPerCut(test),
  };
}

/** Several tubs of one cut become one line. They share a price; the first gives the name and the id. */
export function merged(test: Test): Test {
  const lines: Line[] = [];
  for (const l of test.lines) {
    const at = lines.findIndex((m) => m.kind === l.kind && nameKey(m.name) === nameKey(l.name));
    const same = lines[at];
    if (same) lines[at] = { ...same, weight: same.weight + l.weight };
    else lines.push(l);
  }
  return { ...test, lines };
}
