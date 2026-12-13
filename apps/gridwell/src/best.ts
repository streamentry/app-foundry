import type { SolveRecord } from './domain';

/** Two records are the same solve when seed and completion time both match (stored copies are not object-identical). */
const isSameSolve = (a: SolveRecord, b: SolveRecord): boolean => a.seed === b.seed && a.completedAt === b.completedAt;

/** True when `record` is in `records` and is strictly faster than every OTHER record of the same difficulty,
 *  and at least one other record of that difficulty exists (a first solve has nothing to beat). */
export function isNewBest(records: readonly SolveRecord[], record: SolveRecord | null): boolean {
  if (record === null) return false;
  if (!records.some((r) => isSameSolve(r, record))) return false;
  const rivals = records.filter((r) => r.difficulty === record.difficulty && !isSameSolve(r, record));
  if (rivals.length === 0) return false;
  return rivals.every((r) => record.elapsedMs < r.elapsedMs);
}
