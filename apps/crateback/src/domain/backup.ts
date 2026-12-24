import { isDay } from './days.ts';
import { readSettings, type Settings } from './settings.ts';
import {
  MAX_COUNT,
  MAX_NAME,
  MAX_NOTE,
  type Book,
  type CrateType,
  type Customer,
  type Entry,
} from './types.ts';

export const BACKUP_APP = 'crateback';
export const BACKUP_VERSION = 1;
/** Room for several years of a busy round, so that the app never refuses its own backup. */
export const BACKUP_MAX_BYTES = 40_000_000;

export type BackupFailure =
  | 'too_large'
  | 'not_json'
  | 'bad_shape'
  | 'wrong_app'
  | 'newer_version'
  | 'bad_settings'
  | 'bad_type'
  | 'bad_customer'
  | 'bad_entry'
  | 'duplicate_id'
  | 'duplicate_name'
  | 'broken_link';

export type BackupResult =
  | {
      readonly ok: true;
      readonly book: Book;
      readonly settings: Settings;
      readonly exportedAt: number;
    }
  | { readonly ok: false; readonly reason: BackupFailure };

export function exportBackup(book: Book, settings: Settings, exportedAt: number): string {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt, settings, book });
}

/** Bytes the text takes in a UTF-8 file. */
function fileSize(text: string): number {
  let bytes = 0;
  for (const letter of text) {
    const code = letter.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export type BackupWrite =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: 'too_large' };

/** The backup to save, unless it is a file that restore would refuse. */
export function writeBackup(
  book: Book,
  settings: Settings,
  exportedAt: number,
  most: number = BACKUP_MAX_BYTES,
): BackupWrite {
  const text = exportBackup(book, settings, exportedAt);
  return fileSize(text) > most ? { ok: false, reason: 'too_large' } : { ok: true, text };
}

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80;
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const isWhole = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
const isStamp = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function readType(v: unknown): CrateType | null {
  if (!isObject(v)) return null;
  const { id, name, depositMinor, owned, retired, createdAt } = v;
  if (
    !isId(id) ||
    !isText(name, MAX_NAME) ||
    name.trim() === '' ||
    typeof retired !== 'boolean' ||
    !isStamp(createdAt)
  ) {
    return null;
  }
  if (depositMinor !== null && !isWhole(depositMinor, Number.MAX_SAFE_INTEGER)) return null;
  if (owned !== null && !isWhole(owned, Number.MAX_SAFE_INTEGER)) return null;
  return { id, name, depositMinor, owned, retired, createdAt };
}

function readCustomer(v: unknown): Customer | null {
  if (!isObject(v)) return null;
  const { id, name, note, retired, createdAt } = v;
  if (!isId(id) || !isText(name, MAX_NAME) || name.trim() === '' || !isText(note, MAX_NOTE))
    return null;
  if (typeof retired !== 'boolean' || !isStamp(createdAt)) return null;
  return { id, name, note, retired, createdAt };
}

function readEntry(v: unknown): Entry | null {
  if (!isObject(v)) return null;
  const { id, stopId, customerId, typeId, day, at, out, back, lost, note, voidedAt } = v;
  if (
    !isId(id) ||
    !isId(stopId) ||
    !isId(customerId) ||
    !isId(typeId) ||
    !isDay(day) ||
    !isStamp(at)
  )
    return null;
  if (!isWhole(out, MAX_COUNT) || !isWhole(back, MAX_COUNT) || !isWhole(lost, MAX_COUNT))
    return null;
  if (out + back + lost === 0 || !isText(note, MAX_NOTE)) return null;
  if (voidedAt !== null && !isStamp(voidedAt)) return null;
  return { id, stopId, customerId, typeId, day, at, out, back, lost, note, voidedAt };
}

function readAll<T>(list: unknown, read: (v: unknown) => T | null): T[] | null {
  if (!Array.isArray(list)) return null;
  const items: T[] = [];
  for (const raw of list) {
    const item = read(raw);
    if (item === null) return null;
    items.push(item);
  }
  return items;
}

const repeats = (values: readonly string[]): boolean => new Set(values).size !== values.length;

export type BookResult =
  | { readonly ok: true; readonly book: Book }
  | { readonly ok: false; readonly reason: BackupFailure };

/** Checks a whole book read from a file or from storage: one bad line refuses the lot. */
export function readBook(raw: unknown): BookResult {
  const fail = (reason: BackupFailure): BookResult => ({ ok: false, reason });
  if (!isObject(raw)) return fail('bad_shape');
  const types = readAll(raw.types, readType);
  if (types === null) return fail('bad_type');
  const customers = readAll(raw.customers, readCustomer);
  if (customers === null) return fail('bad_customer');
  const entries = readAll(raw.entries, readEntry);
  if (entries === null) return fail('bad_entry');
  if (
    repeats(types.map((t) => t.id)) ||
    repeats(customers.map((c) => c.id)) ||
    repeats(entries.map((e) => e.id))
  ) {
    return fail('duplicate_id');
  }
  const fold = (name: string): string => name.trim().toLowerCase();
  if (repeats(types.map((t) => fold(t.name))) || repeats(customers.map((c) => fold(c.name))))
    return fail('duplicate_name');
  const typeIds = new Set(types.map((t) => t.id));
  const customerIds = new Set(customers.map((c) => c.id));
  if (entries.some((e) => !typeIds.has(e.typeId) || !customerIds.has(e.customerId)))
    return fail('broken_link');
  return { ok: true, book: { types, customers, entries } };
}

/** Reads a backup file. Nothing is accepted unless all of it is good. */
export function parseBackup(text: string): BackupResult {
  const fail = (reason: BackupFailure): BackupResult => ({ ok: false, reason });
  if (text.length > BACKUP_MAX_BYTES) return fail('too_large');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('not_json');
  }
  if (!isObject(raw) || !isObject(raw.book)) return fail('bad_shape');
  if (raw.app !== BACKUP_APP) return fail('wrong_app');
  if (typeof raw.version !== 'number' || raw.version < 1) return fail('bad_shape');
  if (raw.version > BACKUP_VERSION) return fail('newer_version');
  const settings = readSettings(raw.settings);
  if (settings === null) return fail('bad_settings');
  const read = readBook(raw.book);
  if (!read.ok) return read;
  const exportedAt = isStamp(raw.exportedAt) ? raw.exportedAt : 0;
  return { ok: true, book: read.book, settings, exportedAt };
}
