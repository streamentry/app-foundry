import { makeAccount, makeEntry, makeRate, makeRule, makeSettings, makeTrip, makeWindow } from './validate.ts';
import type { Account, BalanceEntry, Rate, Rule, RuleWindow, Settings, TravelMode, Trip } from './types.ts';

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
function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
function nullable<T>(r: Rec, key: string, read: (r: Rec, key: string) => T): T | null {
  if (!(key in r)) throw new RangeError(`Backup field ${key} is missing`);
  return r[key] === null ? null : read(r, key);
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readTrip(v: unknown): Trip {
  const r = asRecord(v, 'Trip');
  return makeTrip({ id: str(r, 'id'), place: str(r, 'place'), entry: str(r, 'entry'), exit: nullable(r, 'exit', str), note: str(r, 'note'), planned: bool(r, 'planned') }, null);
}

function readWindow(v: unknown): RuleWindow {
  const r = asRecord(v, 'Window');
  const type = str(r, 'type');
  if (type === 'ROLLING') return makeWindow({ type, days: num(r, 'days') });
  if (type === 'CALENDAR_YEAR') return makeWindow({ type });
  if (type === 'FIXED') return makeWindow({ type, start: str(r, 'start'), end: str(r, 'end') });
  throw new RangeError('A rule window is not valid');
}

export function readRule(v: unknown): Rule {
  const r = asRecord(v, 'Rule');
  const places = list(r, 'places').map((p) => {
    if (typeof p !== 'string') throw new RangeError('A rule place is not valid');
    return p;
  });
  return makeRule({
    id: str(r, 'id'), name: str(r, 'name'), places, limitDays: num(r, 'limitDays'), window: readWindow(r.window), travelMode: str(r, 'travelMode') as TravelMode,
  });
}

export function readAccount(v: unknown): Account {
  const r = asRecord(v, 'Account');
  return makeAccount({ id: str(r, 'id'), label: str(r, 'label'), currency: str(r, 'currency') });
}

export function readEntry(v: unknown): BalanceEntry {
  const r = asRecord(v, 'Balance');
  return makeEntry({ id: str(r, 'id'), accountId: str(r, 'accountId'), date: str(r, 'date'), balanceMinor: num(r, 'balanceMinor') });
}

export function readRate(v: unknown): Rate {
  const r = asRecord(v, 'Rate');
  return makeRate({ year: num(r, 'year'), currency: str(r, 'currency'), rateMicros: num(r, 'rateMicros') });
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  return makeSettings({
    nearDays: num(r, 'nearDays'), homeCurrency: str(r, 'homeCurrency'), thresholdMinor: nullable(r, 'thresholdMinor', num), setupDone: bool(r, 'setupDone'),
  });
}
