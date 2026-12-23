import type { UnitRow } from './board.ts';
import { firstParam, type RouteParam } from './prefill.ts';

/**
 * A round is one walk past the units that need a reading: units still out of range first (their recheck), then
 * units that are due, in board order. Units without limits are left out because they cannot record.
 */
export function roundQueue(board: readonly UnitRow[]): string[] {
  return board.filter((r) => r.status === 'out' || r.status === 'due').map((r) => r.unit.id);
}

/** Every unit that can record, for a full round when nothing is due. */
export function fullRound(board: readonly UnitRow[]): string[] {
  return board.filter((r) => r.status !== 'noLimits').map((r) => r.unit.id);
}

export const encodeQueue = (ids: readonly string[]): string => ids.join(',');

/** Unit ids from a route parameter, without blanks, repeats or units that no longer exist. */
export function decodeQueue(value: RouteParam, known: ReadonlySet<string>): string[] {
  return [...new Set((firstParam(value) ?? '').split(',').filter((id) => id !== '' && known.has(id)))];
}

/** The unit whose next check comes first, for "next check" on a board where nothing is due. */
export function nextCheck(board: readonly UnitRow[]): UnitRow | null {
  return board.reduce<UnitRow | null>((first, row) => {
    if (row.status !== 'ok' || row.dueAt === null) return first;
    return first === null || first.dueAt === null || row.dueAt < first.dueAt ? row : first;
  }, null);
}
