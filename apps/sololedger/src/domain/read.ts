import { makeCategory, makeEntry, makeQuarterEvent, makeRate, makeSettings } from './validate.ts';
import type { Category, Entry, EntryKind, EntryStatus, QuarterEvent, QuarterEventKind, Settings, TaxMode, TaxRate } from './types.ts';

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
export function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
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
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  return makeSettings({
    businessName: str(r, 'businessName'), currency: str(r, 'currency'), fiscalStartMonth: num(r, 'fiscalStartMonth'), setupDone: bool(r, 'setupDone'),
  });
}

export function readRate(v: unknown): TaxRate {
  const r = asRecord(v, 'Rate');
  return makeRate({ id: str(r, 'id'), name: str(r, 'name'), bps: num(r, 'bps') });
}

export function readCategory(v: unknown): Category {
  const r = asRecord(v, 'Category');
  return makeCategory({ id: str(r, 'id'), name: str(r, 'name') });
}

export function readEntry(v: unknown): Entry {
  const r = asRecord(v, 'Entry');
  const voidRaw = r.voided;
  const voided = voidRaw === null || voidRaw === undefined ? null : (() => {
    const vr = asRecord(voidRaw, 'Void record');
    return { on: str(vr, 'on'), reason: str(vr, 'reason') };
  })();
  return makeEntry({
    id: str(r, 'id'), number: num(r, 'number'), date: str(r, 'date'), kind: str(r, 'kind') as EntryKind, description: str(r, 'description'),
    categoryId: str(r, 'categoryId'), amountMinor: num(r, 'amountMinor'), taxBps: num(r, 'taxBps'), taxMode: str(r, 'taxMode') as TaxMode,
    method: str(r, 'method'), note: str(r, 'note'), status: str(r, 'status') as EntryStatus, voided, adjustsId: nullableStr(r, 'adjustsId'),
  });
}

export function readQuarterEvent(v: unknown, fiscalStartMonth: number): QuarterEvent {
  const r = asRecord(v, 'Quarter event');
  return makeQuarterEvent({
    id: str(r, 'id'), quarterStart: str(r, 'quarterStart'), kind: str(r, 'kind') as QuarterEventKind, on: str(r, 'on'), reason: str(r, 'reason'),
  }, fiscalStartMonth);
}
