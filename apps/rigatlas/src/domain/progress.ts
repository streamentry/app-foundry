/**
 * How much of a due interval has been used up, for the thin "route bar" on the Next due panel.
 * Pure: the status words and text still carry the meaning; the bar only shows proportion.
 */
import type { DueLine } from './due.ts';

/**
 * Fraction of the interval already used: 0 when freshly serviced, 1 when due now or past due.
 * Returns null when the line has no schedule (unscheduled, or no baseline) or the value is not finite.
 */
export function usedFraction(line: Pick<DueLine, 'status' | 'fraction'>): number | null {
  if (line.status === 'unscheduled' || line.fraction === null) return null;
  if (!Number.isFinite(line.fraction)) return null;
  return Math.min(1, Math.max(0, 1 - line.fraction));
}
