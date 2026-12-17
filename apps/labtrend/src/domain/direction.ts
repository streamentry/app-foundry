import { changeFrom, resultsOfTest } from './trend.ts';
import type { Result } from './types.ts';

/** The latest change of one test: up, down, same as the one before, or a unit change that cannot be compared. */
export type ChipDirection = 'up' | 'down' | 'same' | 'unit';

/**
 * Direction of the newest result against the one before it, by date (input order does not matter).
 * Null when the test has fewer than two results.
 */
export function latestDirection(results: readonly Result[], testId: string): ChipDirection | null {
  const ordered = resultsOfTest(results, testId);
  const last = ordered.at(-1);
  const previous = ordered.at(-2);
  if (!last || !previous) return null;
  const change = changeFrom(previous, last);
  return change ? change.direction : 'unit';
}

/** Plain words for a spoken label, so the direction never depends on colour or the symbol alone. */
export function directionWords(d: ChipDirection): string {
  switch (d) {
    case 'up': return 'latest up';
    case 'down': return 'latest down';
    case 'same': return 'no change';
    case 'unit': return 'unit changed';
  }
}
