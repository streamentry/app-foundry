import type { DoseStep, Medication, Person, Result, Settings, Span, Test } from './types.ts';
import { makeDoseStep, makeMedication, makePerson, makeResult, makeSettings, makeTest } from './validate.ts';

/** Strict readers for unknown JSON. Each returns a validated record or throws a RangeError. */
export type Rec = Record<string, unknown>;

export function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
export function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function nullableNum(r: Rec, key: string): number | null {
  if (!(key in r)) throw new RangeError(`Backup field ${key} is missing`);
  return r[key] === null ? null : num(r, key);
}
function nullableStr(r: Rec, key: string): string | null {
  if (!(key in r)) throw new RangeError(`Backup field ${key} is missing`);
  return r[key] === null ? null : str(r, key);
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readPerson(v: unknown): Person {
  const r = asRecord(v, 'Person');
  return makePerson({ id: str(r, 'id'), name: str(r, 'name') });
}

export function readTest(v: unknown): Test {
  const r = asRecord(v, 'Test');
  return makeTest({
    id: str(r, 'id'), personId: str(r, 'personId'), name: str(r, 'name'), unit: str(r, 'unit'),
    low: nullableNum(r, 'low'), high: nullableNum(r, 'high'), decimals: num(r, 'decimals'),
  });
}

export function readResult(v: unknown): Result {
  const r = asRecord(v, 'Result');
  return makeResult({
    id: str(r, 'id'), testId: str(r, 'testId'), date: str(r, 'date'), mantissa: num(r, 'mantissa'),
    unit: str(r, 'unit'), lab: str(r, 'lab'), note: str(r, 'note'),
  });
}

function readDose(v: unknown): DoseStep {
  const r = asRecord(v, 'Dose');
  return makeDoseStep({ id: str(r, 'id'), date: str(r, 'date'), mantissa: num(r, 'mantissa'), decimals: num(r, 'decimals') });
}

export function readMedication(v: unknown): Medication {
  const r = asRecord(v, 'Medication');
  return makeMedication({
    id: str(r, 'id'), personId: str(r, 'personId'), name: str(r, 'name'), doseUnit: str(r, 'doseUnit'), schedule: str(r, 'schedule'),
    startDate: str(r, 'startDate'), endDate: nullableStr(r, 'endDate'), doses: list(r, 'doses').map(readDose),
  });
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  const setupDone = r.setupDone;
  if (typeof setupDone !== 'boolean') throw new RangeError('Backup field setupDone is not true or false');
  return makeSettings({ span: str(r, 'span') as Span, setupDone });
}
