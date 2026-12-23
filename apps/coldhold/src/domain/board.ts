import { MS_PER_HOUR } from './dates.ts';
import type { MessageKey } from './messages.ts';
import { isOut, type Reading } from './readings.ts';
import { hasLimits, type HoldUnit } from './units.ts';

export type BoardStatus = 'out' | 'due' | 'noLimits' | 'ok';

/** Status always appears as words; colour only reinforces it. */
export const BOARD_STATUS_KEYS: Readonly<Record<BoardStatus, MessageKey>> = {
  out: 'board.status.out',
  due: 'board.status.due',
  noLimits: 'board.status.noLimits',
  ok: 'board.status.ok',
};

const ORDER: Readonly<Record<BoardStatus, number>> = { out: 0, due: 1, noLimits: 2, ok: 3 };

export interface UnitRow {
  readonly unit: HoldUnit;
  readonly last: Reading | null;
  readonly status: BoardStatus;
  /** Epoch ms when the next check is due, or null when the unit has never been read or has no limits. */
  readonly dueAt: number | null;
}

/** Next check = last reading time + the unit's interval. */
export function dueAt(unit: Pick<HoldUnit, 'intervalHours'>, last: Pick<Reading, 'takenAt'>): number {
  return last.takenAt + unit.intervalHours * MS_PER_HOUR;
}

/** A reading may be this far ahead of the clock. Further ahead, the clock was wrong and the reading proves nothing about now. */
export const CLOCK_DRIFT_MS = 5 * 60_000;

export function boardStatus(unit: HoldUnit, last: Reading | null, now: number): BoardStatus {
  if (!hasLimits(unit)) return 'noLimits';
  if (last && isOut(last.status)) return 'out';
  if (!last || now >= dueAt(unit, last) || last.takenAt > now + CLOCK_DRIFT_MS) return 'due';
  return 'ok';
}

/**
 * Today's board: every unit with its last reading and status. Out-of-range units come first, then units due
 * now, then units that still need limits, then units in range; Cold before Hot and by name within each group.
 */
export function buildBoard(units: readonly HoldUnit[], latest: ReadonlyMap<string, Reading>, now: number): UnitRow[] {
  const rows = units.map((unit): UnitRow => {
    const last = latest.get(unit.id) ?? null;
    return { unit, last, status: boardStatus(unit, last, now), dueAt: hasLimits(unit) && last ? dueAt(unit, last) : null };
  });
  return rows.sort((a, b) => ORDER[a.status] - ORDER[b.status] || compareKind(a, b) || a.unit.name.localeCompare(b.unit.name));
}

function compareKind(a: UnitRow, b: UnitRow): number {
  if (a.unit.kind === b.unit.kind) return 0;
  return a.unit.kind === 'cold' ? -1 : 1;
}

/** Splits sorted rows into the Cold and Hot sections of the board, preserving order. */
export function groupByKind(rows: readonly UnitRow[]): { cold: UnitRow[]; hot: UnitRow[] } {
  return { cold: rows.filter((r) => r.unit.kind === 'cold'), hot: rows.filter((r) => r.unit.kind === 'hot') };
}

export interface BoardCounts { readonly out: number; readonly due: number; readonly noLimits: number; readonly ok: number }

export function countStatuses(rows: readonly UnitRow[]): BoardCounts {
  const counts = { out: 0, due: 0, noLimits: 0, ok: 0 };
  for (const r of rows) counts[r.status] += 1;
  return counts;
}

export interface BandScale {
  /** Scale window in tenths of °C. */
  readonly lo: number;
  readonly hi: number;
  /** In-range segment as fractions 0 to 1 of the window. */
  readonly startFrac: number;
  readonly endFrac: number;
}

const OPEN_SIDE_TENTHS = 150;
const OUTSIDE_TENTHS = 50;

/**
 * The thermometer scale drawn on each row: the allowed band with room either side so a reading that is just
 * outside it still sits on the scale. Returns null when the unit has no limits.
 */
export function bandScale(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>): BandScale | null {
  const { minTenths: min, maxTenths: max } = unit;
  if (min === null && max === null) return null;
  let lo: number;
  let hi: number;
  if (min !== null && max !== null) {
    const pad = Math.max(Math.round((max - min) / 2), 20);
    lo = min - pad;
    hi = max + pad;
  } else if (max !== null) {
    lo = max - OPEN_SIDE_TENTHS;
    hi = max + OUTSIDE_TENTHS;
  } else {
    lo = (min as number) - OUTSIDE_TENTHS;
    hi = (min as number) + OPEN_SIDE_TENTHS;
  }
  const span = hi - lo;
  return {
    lo,
    hi,
    startFrac: min === null ? 0 : (min - lo) / span,
    endFrac: max === null ? 1 : (max - lo) / span,
  };
}

/** Position of a reading on the scale, clamped to 0 to 1. */
export function markerFraction(scale: BandScale, tenths: number): number {
  return Math.min(1, Math.max(0, (tenths - scale.lo) / (scale.hi - scale.lo)));
}
