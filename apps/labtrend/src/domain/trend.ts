import { percentChangeBps } from './numbers.ts';
import type { Band, Result, Test } from './types.ts';

/** Oldest first: by date, then by id so results typed the same day keep a stable order. */
export function sortResults<T extends Pick<Result, 'date' | 'id'>>(results: readonly T[]): T[] {
  return [...results].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Where a result sits against the range the user copied from their report. A result typed in a unit other
 * than the test's current unit is never compared, because the range is in the current unit.
 */
export function bandOf(test: Pick<Test, 'unit' | 'low' | 'high'>, result: Pick<Result, 'unit' | 'mantissa'>): Band {
  if ((test.low === null && test.high === null) || result.unit !== test.unit) return 'noRange';
  if (test.low !== null && result.mantissa < test.low) return 'below';
  if (test.high !== null && result.mantissa > test.high) return 'above';
  return 'within';
}

export type Direction = 'up' | 'down' | 'same';

export interface Change {
  /** v minus p, a mantissa at the test's decimals. */
  readonly delta: number;
  /** Basis points, or null when the previous value is 0. */
  readonly bps: number | null;
  readonly direction: Direction;
}

/** Change from the previous result. Null when there is none, or when its unit differs (never converted). */
export function changeFrom(previous: Pick<Result, 'mantissa' | 'unit'> | undefined, current: Pick<Result, 'mantissa' | 'unit'>): Change | null {
  if (!previous || previous.unit !== current.unit) return null;
  const delta = current.mantissa - previous.mantissa;
  return { delta, bps: percentChangeBps(previous.mantissa, current.mantissa), direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same' };
}

export interface ResultView {
  readonly result: Result;
  readonly band: Band;
  readonly change: Change | null;
  readonly unitChanged: boolean;
}

/** Each result of one test with its band and change from the one before it. Input order does not matter. */
export function annotate(test: Test, results: readonly Result[]): ResultView[] {
  const sorted = sortResults(results);
  return sorted.map((result, i) => {
    const previous = i > 0 ? sorted[i - 1] : undefined;
    return { result, band: bandOf(test, result), change: changeFrom(previous, result), unitChanged: previous !== undefined && previous.unit !== result.unit };
  });
}

export function resultsOfTest(results: readonly Result[], testId: string): Result[] {
  return sortResults(results.filter((r) => r.testId === testId));
}

/** The test whose newest result is latest: the one the home chart opens on. */
export function defaultTestId(tests: readonly Test[], results: readonly Result[]): string | null {
  if (tests.length === 0) return null;
  const newest = sortResults(results).filter((r) => tests.some((t) => t.id === r.testId)).pop();
  return newest ? newest.testId : (tests[0]?.id ?? null);
}

/** Most recent results across the given tests, newest first. */
export function recentResults(tests: readonly Test[], results: readonly Result[], limit: number): { readonly test: Test; readonly view: ResultView }[] {
  const out: { readonly test: Test; readonly view: ResultView }[] = [];
  for (const test of tests) {
    for (const view of annotate(test, results.filter((r) => r.testId === test.id))) out.push({ test, view });
  }
  return out
    .sort((a, b) => (a.view.result.date === b.view.result.date ? (a.view.result.id < b.view.result.id ? 1 : -1) : a.view.result.date < b.view.result.date ? 1 : -1))
    .slice(0, limit);
}
