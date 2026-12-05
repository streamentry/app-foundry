/** Strict constructors: every record is validated and normalised before it is stored, exported or restored. */
import { assertDateKey } from './dates.ts';
import { cleanText } from './text.ts';
import {
  MAX_INTERVAL_MONTHS, MAX_ITEM_IDS, MAX_LEAD_DAYS, MAX_LEAD_TENTHS, MAX_NAME, MAX_SHORT, MAX_TAIL, MAX_TEXT,
  TACH_KINDS, type Aircraft, type LogEntry, type MaintItem, type TachReading,
} from './types.ts';
import { MAX_TENTHS } from './hours.ts';

function tenths(value: number, label: string, min = 0): number {
  if (!Number.isInteger(value) || value < min || value > MAX_TENTHS) throw new RangeError(`${label} is not a valid number of hours`);
  return value;
}

function optionalTenths(value: number | null, label: string, min = 0): number | null {
  return value === null ? null : tenths(value, label, min);
}

export function makeAircraft(input: Aircraft): Aircraft {
  if (!input.id) throw new RangeError('Missing id');
  const tail = cleanText(input.tail, MAX_TAIL, 'Tail number', true).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9 -]*$/.test(tail)) throw new RangeError('Tail number can use letters, digits, spaces and hyphens');
  if (!Number.isInteger(input.leadTenths) || input.leadTenths < 0 || input.leadTenths > MAX_LEAD_TENTHS) {
    throw new RangeError('The hours warning must be between 0 and 1,000 hours');
  }
  if (!Number.isInteger(input.leadDays) || input.leadDays < 0 || input.leadDays > MAX_LEAD_DAYS) {
    throw new RangeError('The days warning must be between 0 and 365 days');
  }
  return {
    id: input.id,
    tail,
    makeModel: cleanText(input.makeModel, MAX_NAME, 'Make and model'),
    serial: cleanText(input.serial, MAX_SHORT, 'Serial number'),
    engineNote: cleanText(input.engineNote, MAX_TEXT, 'Engine note'),
    tachTenths: tenths(input.tachTenths, 'Tach'),
    tachDate: assertDateKey(input.tachDate),
    leadTenths: input.leadTenths,
    leadDays: input.leadDays,
  };
}

export function makeItem(input: MaintItem): MaintItem {
  if (!input.id || !input.aircraftId) throw new RangeError('Missing id');
  const intervalTenths = optionalTenths(input.intervalTenths, 'Interval hours', 1);
  const months = input.intervalMonths;
  if (months !== null && (!Number.isInteger(months) || months < 1 || months > MAX_INTERVAL_MONTHS)) {
    throw new RangeError(`Interval months must be a whole number from 1 to ${MAX_INTERVAL_MONTHS}`);
  }
  if (input.endOfMonth && months === null) throw new RangeError('End of month needs an interval in months');
  return {
    id: input.id,
    aircraftId: input.aircraftId,
    name: cleanText(input.name, MAX_NAME, 'Item name', true),
    intervalTenths,
    intervalMonths: months,
    endOfMonth: input.endOfMonth,
    lastDoneDate: input.lastDoneDate ? assertDateKey(input.lastDoneDate) : null,
    lastDoneTenths: optionalTenths(input.lastDoneTenths, 'Last done tach'),
    starter: input.starter,
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeLogEntry(input: LogEntry): LogEntry {
  if (!input.id || !input.aircraftId) throw new RangeError('Missing id');
  if (input.itemIds.length > MAX_ITEM_IDS) throw new RangeError('Too many items on one entry');
  if (new Set(input.itemIds).size !== input.itemIds.length) throw new RangeError('An entry lists the same item twice');
  return {
    id: input.id,
    aircraftId: input.aircraftId,
    date: assertDateKey(input.date),
    tachTenths: tenths(input.tachTenths, 'Tach'),
    description: cleanText(input.description, MAX_TEXT, 'Description', true),
    performedBy: cleanText(input.performedBy, MAX_NAME, 'Performed by'),
    certNumber: cleanText(input.certNumber, MAX_SHORT, 'Certificate number'),
    itemIds: [...input.itemIds],
    notes: cleanText(input.notes, MAX_TEXT, 'Parts and notes'),
  };
}

export function makeTachReading(input: TachReading): TachReading {
  if (!input.id || !input.aircraftId) throw new RangeError('Missing id');
  if (!TACH_KINDS.includes(input.kind)) throw new RangeError('Unknown tach reading kind');
  return {
    id: input.id,
    aircraftId: input.aircraftId,
    date: assertDateKey(input.date),
    tenths: tenths(input.tenths, 'Tach'),
    kind: input.kind,
  };
}
