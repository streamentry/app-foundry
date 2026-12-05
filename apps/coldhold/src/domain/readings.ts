import { MAX_MOMENT_MS, MIN_MOMENT_MS } from './dates.ts';
import { MAX_TENTHS_C, MIN_TENTHS_C } from './temperature.ts';
import { cleanInitials, cleanText, MAX_NAME, MAX_TEXT } from './text.ts';
import { hasLimits, type HoldUnit } from './units.ts';

export const READING_STATUSES = ['ok', 'low', 'high'] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];

export const STATUS_WORDS: Readonly<Record<ReadingStatus, string>> = {
  ok: 'In range',
  low: 'Too cold',
  high: 'Too warm',
};

/** Minutes after an out-of-range reading at which the recheck reminder fires. */
export const RECHECK_MINUTES = 30;

/**
 * One saved temperature. Readings are append-only: they carry the band that applied when they were taken, so
 * editing a unit's limits later never re-classifies history. An out-of-range reading always carries an action.
 */
export interface Reading {
  readonly id: string;
  readonly unitId: string;
  /** Epoch milliseconds, stamped by the device when saved. */
  readonly takenAt: number;
  /** Integer tenths of °C. */
  readonly tenths: number;
  readonly initials: string;
  readonly status: ReadingStatus;
  readonly bandMin: number | null;
  readonly bandMax: number | null;
  /** Corrective action label as chosen at the time; empty when the reading is in range. */
  readonly action: string;
  readonly note: string;
  /** Id of the out-of-range reading this one rechecks, or null. */
  readonly recheckOf: string | null;
}

/** Inclusive bands: a reading exactly on the minimum or maximum is in range. */
export function classify(tenths: number, min: number | null, max: number | null): ReadingStatus {
  if (min !== null && tenths < min) return 'low';
  if (max !== null && tenths > max) return 'high';
  return 'ok';
}

export function isOut(status: ReadingStatus): boolean {
  return status !== 'ok';
}

function assertTenths(tenths: number): void {
  if (!Number.isInteger(tenths) || tenths < MIN_TENTHS_C || tenths > MAX_TENTHS_C) {
    throw new RangeError('The reading must be a whole number of tenths between -60.0 and 300.0 °C');
  }
}

/** Validates the invariants of a stored reading, including the corrective action rule. */
export function makeReading(input: Reading): Reading {
  assertTenths(input.tenths);
  if (!Number.isInteger(input.takenAt) || input.takenAt < MIN_MOMENT_MS || input.takenAt > MAX_MOMENT_MS) {
    throw new RangeError('The reading time is not valid');
  }
  for (const side of [input.bandMin, input.bandMax]) {
    if (side !== null) assertTenths(side);
  }
  if (input.bandMin === null && input.bandMax === null) throw new RangeError('A reading needs a unit with limits set');
  if (!READING_STATUSES.includes(input.status)) throw new RangeError('Reading status is not valid');
  if (classify(input.tenths, input.bandMin, input.bandMax) !== input.status) {
    throw new RangeError('Reading status does not match its temperature and band');
  }
  const action = cleanText(input.action, MAX_NAME, 'Corrective action');
  if (isOut(input.status) && action === '') throw new RangeError('An out-of-range reading needs a corrective action');
  if (!isOut(input.status) && action !== '') throw new RangeError('An in-range reading carries no corrective action');
  if (input.recheckOf === input.id) throw new RangeError('A reading cannot recheck itself');
  return {
    id: cleanText(input.id, 80, 'Reading id', true),
    unitId: cleanText(input.unitId, 80, 'Unit id', true),
    takenAt: input.takenAt,
    tenths: input.tenths,
    initials: cleanInitials(input.initials),
    status: input.status,
    bandMin: input.bandMin,
    bandMax: input.bandMax,
    action,
    note: cleanText(input.note, MAX_TEXT, 'Note'),
    recheckOf: input.recheckOf === null ? null : cleanText(input.recheckOf, 80, 'Recheck link', true),
  };
}

export interface NewReading {
  readonly id: string;
  readonly unit: HoldUnit;
  readonly tenths: number;
  readonly initials: string;
  readonly now: number;
  readonly action?: string;
  readonly note?: string;
  readonly recheckOf?: string | null;
}

/**
 * Builds a reading ready to save. A unit without limits cannot record, and a reading outside the band cannot be
 * built without a corrective action, so the rule holds before anything touches storage.
 */
export function buildReading(input: NewReading): Reading {
  const { unit } = input;
  if (!hasLimits(unit)) throw new RangeError(`Set limits for ${unit.name} before recording a reading`);
  assertTenths(input.tenths);
  const status = classify(input.tenths, unit.minTenths, unit.maxTenths);
  return makeReading({
    id: input.id,
    unitId: unit.id,
    takenAt: input.now,
    tenths: input.tenths,
    initials: input.initials,
    status,
    bandMin: unit.minTenths,
    bandMax: unit.maxTenths,
    action: isOut(status) ? (input.action ?? '') : '',
    note: input.note ?? '',
    recheckOf: input.recheckOf ?? null,
  });
}

/** The reading a new one should recheck: the unit's last reading when it was out of range. */
export function defaultRecheckOf(last: Reading | null): string | null {
  return last && isOut(last.status) ? last.id : null;
}

/** When the recheck reminder for an out-of-range reading is due. */
export function recheckDueAt(reading: Pick<Reading, 'takenAt'>): number {
  return reading.takenAt + RECHECK_MINUTES * 60_000;
}

export function compareNewestFirst(a: Reading, b: Reading): number {
  return b.takenAt - a.takenAt || b.id.localeCompare(a.id);
}
