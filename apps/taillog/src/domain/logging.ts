/** State transitions for tach readings and maintenance entries. All pure: they return new records. */
import { assertDateKey, daysBetween, type DateKey } from './dates.ts';
import { formatTenths } from './hours.ts';
import { makeAircraft, makeItem, makeLogEntry, makeTachReading } from './model.ts';
import type { Aircraft, LogEntry, MaintItem, TachKind, TachReading } from './types.ts';

export interface TachUpdate {
  readonly aircraft: Aircraft;
  readonly reading: TachReading;
}

/**
 * Records a new tach figure. A figure below the current one is refused unless the owner marks it as a
 * correction, so the tach never goes backwards silently. An equal figure is allowed (the date moves).
 */
export function applyTach(aircraft: Aircraft, tenths: number, date: DateKey, correction: boolean, id: string): TachUpdate {
  assertDateKey(date);
  if (tenths < aircraft.tachTenths && !correction) {
    throw new RangeError(`That is lower than the last reading (${formatTenths(aircraft.tachTenths)} hr). Mark it as a corrected reading to continue.`);
  }
  const kind: TachKind = tenths < aircraft.tachTenths ? 'correction' : 'reading';
  const reading = makeTachReading({ id, aircraftId: aircraft.id, date, tenths, kind });
  return { aircraft: makeAircraft({ ...aircraft, tachTenths: tenths, tachDate: date }), reading };
}

/** A decrease needs the explicit confirmation described above. */
export function isTachDecrease(aircraft: Pick<Aircraft, 'tachTenths'>, tenths: number): boolean {
  return tenths < aircraft.tachTenths;
}

/**
 * Resets each satisfied item's last-done date and tach to the entry's values. An item is left alone when the
 * entry is older than what it already records, so entering history never moves a due date backwards.
 */
export function applyLogEntry(items: readonly MaintItem[], entry: LogEntry): MaintItem[] {
  const ids = new Set(entry.itemIds);
  return items.map((item) => {
    if (!ids.has(item.id) || item.aircraftId !== entry.aircraftId) return item;
    if (item.lastDoneDate !== null && daysBetween(item.lastDoneDate, entry.date) < 0) return item;
    return makeItem({ ...item, lastDoneDate: entry.date, lastDoneTenths: entry.tachTenths, starter: false });
  });
}

export interface LogResult {
  readonly entry: LogEntry;
  readonly items: readonly MaintItem[];
  /** The raised tach reading when the entry's tach is above the aircraft's current figure; otherwise null. */
  readonly tach: TachUpdate | null;
}

/** Builds the validated entry, the updated items and, when the entry's tach is higher, a new tach reading. */
export function logMaintenance(aircraft: Aircraft, items: readonly MaintItem[], input: LogEntry, readingId: string): LogResult {
  const entry = makeLogEntry(input);
  if (entry.aircraftId !== aircraft.id) throw new RangeError('This entry belongs to another aircraft');
  const owned = new Set(items.filter((i) => i.aircraftId === aircraft.id).map((i) => i.id));
  if (entry.itemIds.some((id) => !owned.has(id))) throw new RangeError('This entry lists an item that is not on this aircraft');
  const readingDate = daysBetween(aircraft.tachDate, entry.date) > 0 ? entry.date : aircraft.tachDate;
  const tach = entry.tachTenths > aircraft.tachTenths ? applyTach(aircraft, entry.tachTenths, readingDate, false, readingId) : null;
  return { entry, items: applyLogEntry(items, entry), tach };
}

/** Newest first by date, then by tach, then id. */
export function sortLog(entries: readonly LogEntry[]): LogEntry[] {
  return [...entries].sort((a, b) =>
    b.date.localeCompare(a.date) || b.tachTenths - a.tachTenths || b.id.localeCompare(a.id));
}

/** Newest first. */
export function sortReadings(readings: readonly TachReading[]): TachReading[] {
  return [...readings].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
