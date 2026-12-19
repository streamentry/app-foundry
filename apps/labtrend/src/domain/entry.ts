import { sortResults } from './trend.ts';
import type { Result } from './types.ts';

/**
 * The latest result of one test, the value a new entry is compared with. `excludeId` leaves out the result
 * being edited. When `beforeDate` is given, only results on or before that date count.
 */
export function lastResultOf(results: readonly Result[], testId: string, excludeId?: string, beforeDate?: string): Result | undefined {
  const candidates = results.filter((r) => r.testId === testId && r.id !== excludeId && (beforeDate === undefined || r.date <= beforeDate));
  return sortResults(candidates).pop();
}

export type SlipCheck = 'tenfoldUp' | 'tenfoldDown';

/**
 * Flags a value that is ten times the previous one, or a tenth of it, which usually means the decimal point
 * was typed in the wrong place. Null when there is no previous value, the units differ, or either value is 0.
 */
export function slipCheck(previous: Pick<Result, 'mantissa' | 'unit'> | undefined, mantissa: number, unit: string): SlipCheck | null {
  if (!previous || previous.unit.trim() !== unit.trim() || previous.mantissa === 0 || mantissa === 0) return null;
  const before = Math.abs(previous.mantissa);
  const now = Math.abs(mantissa);
  if (now >= 10 * before) return 'tenfoldUp';
  if (now * 10 <= before) return 'tenfoldDown';
  return null;
}
