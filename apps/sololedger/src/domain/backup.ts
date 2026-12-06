import { asRecord, list, num, readCategory, readEntry, readQuarterEvent, readRate, readSettings, str } from './read.ts';
import { makeCounters } from './validate.ts';
import {
  MAX_CATEGORIES, MAX_RATES, type Category, type Counters, type Entry, type QuarterEvent, type Settings, type TaxRate,
} from './types.ts';

export const BACKUP_FORMAT = 'sololedger-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 20 * 1024 * 1024;
export const MAX_BACKUP_ENTRIES = 60_000;
export const MAX_BACKUP_EVENTS = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly counters: Counters;
  readonly rates: readonly TaxRate[];
  readonly categories: readonly Category[];
  readonly entries: readonly Entry[];
  readonly quarterEvents: readonly QuarterEvent[];
}

export type BackupData = Omit<Backup, 'format' | 'version' | 'exportedAt'>;

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

/** UTF-8 size of a string, since restore compares the file size in bytes against the cap. */
function utf8Length(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff) { bytes += 4; i++; } else bytes += 3;
  }
  return bytes;
}

/** Compact JSON for a backup file. Refuses, with a plain message, a backup that restore would reject for size. */
export function backupJson(backup: Backup): string {
  if (backup.entries.length > MAX_BACKUP_ENTRIES) throw new RangeError(`This ledger has more than ${MAX_BACKUP_ENTRIES.toLocaleString('en-US')} entries, which is more than a backup can hold. Export CSV instead.`);
  if (backup.quarterEvents.length > MAX_BACKUP_EVENTS) throw new RangeError('This ledger has more quarter history than a backup can hold. Export CSV instead.');
  const json = JSON.stringify(backup);
  if (utf8Length(json) > MAX_BACKUP_CHARS) throw new RangeError('This ledger is too large to back up as one file. Export CSV instead.');
  return json;
}

function assertUnique(values: readonly (string | number)[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Each quarter starts open, so its events must run closed, reopened, closed, and so on. */
function checkEventOrder(events: readonly QuarterEvent[]): void {
  const last = new Map<string, QuarterEvent['kind']>();
  for (const e of events) {
    const prev = last.get(e.quarterStart);
    if ((prev === undefined && e.kind !== 'closed') || (prev !== undefined && prev === e.kind)) throw new RangeError('Quarter events are out of order');
    last.set(e.quarterStart, e.kind);
  }
}

function checkEntries(d: BackupData): void {
  const categories = new Set(d.categories.map((c) => c.id));
  const byId = new Map(d.entries.map((e) => [e.id, e] as const));
  for (const e of d.entries) {
    if (!categories.has(e.categoryId)) throw new RangeError('An entry refers to a missing category');
    if (e.adjustsId === null) continue;
    const original = byId.get(e.adjustsId);
    if (!original) throw new RangeError('An adjusting entry refers to a missing entry');
    if (original.number >= e.number) throw new RangeError('An adjusting entry must come after the entry it corrects');
  }
}

/** Whole-collection integrity: ids, numbers, counters, foreign keys and quarter history. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  assertUnique(d.rates.map((r) => r.id), 'rate ids');
  assertUnique(d.categories.map((c) => c.id), 'category ids');
  assertUnique(d.entries.map((e) => e.id), 'entry ids');
  assertUnique(d.entries.map((e) => e.number), 'entry numbers');
  assertUnique(d.quarterEvents.map((e) => e.id), 'quarter event ids');
  if (d.rates.length > MAX_RATES) throw new RangeError('Backup has too many rates');
  if (d.categories.length > MAX_CATEGORIES) throw new RangeError('Backup has too many categories');
  const maxNumber = d.entries.reduce((m, e) => Math.max(m, e.number), 0);
  if (d.counters.nextEntry <= maxNumber) throw new RangeError('The entry counter would reuse a number');
  checkEntries(d);
  checkEventOrder(d.quarterEvents);
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a SoloLedger backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a SoloLedger backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a SoloLedger backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const settings = readSettings(r.settings);
  const c = asRecord(r.counters, 'Counters');
  const data: BackupData = {
    settings, counters: makeCounters({ nextEntry: num(c, 'nextEntry') }),
    rates: capped(list(r, 'rates'), MAX_RATES, readRate, 'rates'),
    categories: capped(list(r, 'categories'), MAX_CATEGORIES, readCategory, 'categories'),
    entries: capped(list(r, 'entries'), MAX_BACKUP_ENTRIES, readEntry, 'entries'),
    quarterEvents: capped(list(r, 'quarterEvents'), MAX_BACKUP_EVENTS, (v) => readQuarterEvent(v, settings.fiscalStartMonth), 'quarter events'),
  };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}

/** Counters after a restore: never lower than the current ones, so issued numbers are skipped, not reused. */
export function mergeCounters(current: Counters, backup: Counters): Counters {
  return { nextEntry: Math.max(current.nextEntry, backup.nextEntry) };
}
