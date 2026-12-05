/** Strict constructors. Every record read from the database, a form or a backup passes through one of these. */
import { lineTotalMinor } from './calc.ts';
import { assertDateKey } from './dates.ts';
import { MAX_BPS, MAX_MARKUP_BPS, MAX_MINUTES, MAX_MONEY_MINOR, MAX_QTY_HUNDREDTHS } from './money.ts';
import {
  DECISIONS, GLYPHS, GRADES, LINE_KINDS, METHODS, ODOMETER_UNITS, PRICEABLE, STATUSES,
  type DecisionRecord, type EstimateLine, type Inspection, type Item, type Settings, type Tombstone,
} from './types.ts';

export const MAX_TEXT = 80;
export const MAX_NOTE = 1000;
export const MAX_NUMBER = 999_999;
const CURRENCY_RE = /^[A-Z]{3}$/;

export function oneOf<T extends string>(list: readonly T[], value: string, label: string): T {
  const found = list.find((v) => v === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

export function intIn(value: number, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

function text(value: string, max: number, label: string): string {
  if (typeof value !== 'string') throw new RangeError(`${label} is not valid`);
  const v = value.trim();
  if (v.length > max) throw new RangeError(`${label} is too long (at most ${max} characters)`);
  return v;
}

function required(value: string, max: number, label: string): string {
  const v = text(value, max, label);
  if (!v) throw new RangeError(`${label} is required`);
  return v;
}

/** A three-letter currency code, upper-cased. */
export function currencyCode(value: string): string {
  const v = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!CURRENCY_RE.test(v)) throw new RangeError('Currency must be a three-letter code like USD');
  return v;
}

function nullableInt(value: number | null, min: number, max: number, label: string): number | null {
  return value === null ? null : intIn(value, min, max, label);
}

export function makeInspection(input: Inspection): Inspection {
  const i = {
    ...input,
    id: required(input.id, 64, 'Inspection id'),
    number: intIn(input.number, 1, MAX_NUMBER, 'Inspection number'),
    status: oneOf(STATUSES, input.status, 'Status'),
    createdOn: assertDateKey(input.createdOn),
    inspectedOn: assertDateKey(input.inspectedOn),
    currency: currencyCode(input.currency),
    customerName: text(input.customerName, MAX_TEXT, 'Customer name'),
    phone: text(input.phone, 40, 'Phone'),
    year: nullableInt(input.year, 1900, 2100, 'Year'),
    make: text(input.make, MAX_TEXT, 'Make'),
    model: text(input.model, MAX_TEXT, 'Model'),
    plate: text(input.plate, 20, 'Plate'),
    vin: text(input.vin, 20, 'VIN').toUpperCase(),
    odometer: nullableInt(input.odometer, 0, 9_999_999, 'Odometer'),
    odometerUnit: oneOf(ODOMETER_UNITS, input.odometerUnit, 'Odometer unit'),
    notes: text(input.notes, MAX_NOTE, 'Notes'),
    taxBps: intIn(input.taxBps, 0, MAX_BPS, 'Tax rate'),
  };
  if (!i.make && !i.model && !i.plate && !i.vin) throw new RangeError('Add at least a make, model, plate or VIN');
  return i;
}

export function makeItem(input: Item): Item {
  return {
    ...input,
    id: required(input.id, 64, 'Item id'),
    inspectionId: required(input.inspectionId, 64, 'Inspection id'),
    position: intIn(input.position, 0, 9_999, 'Position'),
    name: required(input.name, 60, 'System name'),
    glyph: oneOf(GLYPHS, input.glyph, 'Pictogram'),
    grade: oneOf(GRADES, input.grade, 'Grade'),
    note: text(input.note, MAX_NOTE, 'Note'),
  };
}

export function makeRecord(input: DecisionRecord): DecisionRecord {
  return {
    name: required(input.name, MAX_TEXT, 'Name'),
    date: assertDateKey(input.date),
    method: oneOf(METHODS, input.method, 'Method'),
    note: text(input.note, 500, 'Note'),
  };
}

function assertZero(line: EstimateLine, fields: ReadonlyArray<keyof EstimateLine>): void {
  for (const f of fields) {
    if (line[f] !== 0) throw new RangeError(`A ${line.kind} line cannot have ${String(f)}`);
  }
}

function checkAmounts(line: EstimateLine): void {
  if (line.kind === 'labor') {
    intIn(line.minutes, 1, MAX_MINUTES, 'Labor time');
    intIn(line.rateMinor, 0, MAX_MONEY_MINOR, 'Labor rate');
    assertZero(line, ['qtyHundredths', 'unitMinor', 'markupBps']);
    return;
  }
  intIn(line.qtyHundredths, 1, MAX_QTY_HUNDREDTHS, 'Quantity');
  intIn(line.unitMinor, 0, MAX_MONEY_MINOR, 'Unit cost');
  assertZero(line, ['minutes', 'rateMinor']);
  intIn(line.markupBps, 0, MAX_MARKUP_BPS, 'Markup');
  if (line.kind !== 'part') assertZero(line, ['markupBps']);
}

export function makeLine(input: EstimateLine): EstimateLine {
  const line: EstimateLine = {
    ...input,
    id: required(input.id, 64, 'Line id'),
    inspectionId: required(input.inspectionId, 64, 'Inspection id'),
    itemId: input.itemId === null ? null : required(input.itemId, 64, 'Item id'),
    position: intIn(input.position, 0, 9_999, 'Position'),
    description: required(input.description, 120, 'Description'),
    kind: oneOf(LINE_KINDS, input.kind, 'Line kind'),
    decision: oneOf(DECISIONS, input.decision, 'Decision'),
    record: input.record === null ? null : makeRecord(input.record),
  };
  checkAmounts(line);
  lineTotalMinor(line);
  if (line.decision === 'pending' && line.record) throw new RangeError('A line awaiting a decision cannot have a decision record');
  if (line.decision !== 'pending' && !line.record) throw new RangeError('A decided line needs its decision record');
  return line;
}

export function makeSettings(input: Settings): Settings {
  return {
    businessName: text(input.businessName, MAX_TEXT, 'Business name'),
    businessContact: text(input.businessContact, MAX_NOTE, 'Contact details'),
    laborRateMinor: intIn(input.laborRateMinor, 0, MAX_MONEY_MINOR, 'Labor rate'),
    defaultMarkupBps: intIn(input.defaultMarkupBps, 0, MAX_MARKUP_BPS, 'Default markup'),
    currency: currencyCode(input.currency),
    odometerUnit: oneOf(ODOMETER_UNITS, input.odometerUnit, 'Odometer unit'),
    onboarded: input.onboarded === true,
  };
}

export function makeTombstone(input: Tombstone): Tombstone {
  return { number: intIn(input.number, 1, MAX_NUMBER, 'Number'), deletedOn: assertDateKey(input.deletedOn) };
}

export function isPriceable(grade: Item['grade']): boolean {
  return PRICEABLE.includes(grade);
}
