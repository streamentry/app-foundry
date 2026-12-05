import { assertNoOverlaps } from './trips.ts';
import { asRecord, list, readAccount, readEntry, readRate, readRule, readSettings, readTrip, str } from './read.ts';
import type { Account, BackupData, BalanceEntry, Rate, Rule, Settings, Trip } from './types.ts';

export const BACKUP_FORMAT = 'borderbook-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;
export const MAX_TRIPS = 20_000;
export const MAX_RULES = 200;
export const MAX_ACCOUNTS = 500;
export const MAX_ENTRIES = 100_000;
export const MAX_RATES = 5_000;

export interface Backup extends BackupData {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export type { BackupData };

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly (string | number)[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Whole-collection integrity: ids, overlaps, foreign keys, one balance per account per date, one rate per currency and year. */
export function assertIntegrity(d: BackupData): void {
  assertUnique(d.trips.map((t) => t.id), 'trip ids');
  assertUnique(d.rules.map((r) => r.id), 'rule ids');
  assertUnique(d.accounts.map((a) => a.id), 'account ids');
  assertUnique(d.entries.map((e) => e.id), 'balance ids');
  assertUnique(d.entries.map((e) => `${e.accountId}|${e.date}`), 'balances for one account and date');
  assertUnique(d.rates.map((r) => `${r.year}|${r.currency}`), 'rates');
  assertNoOverlaps(d.trips);
  const accounts = new Set(d.accounts.map((a) => a.id));
  if (d.entries.some((e) => !accounts.has(e.accountId))) throw new RangeError('A balance refers to a missing account');
  if (d.rates.some((r) => r.currency === d.settings.homeCurrency)) throw new RangeError('A rate is set for the home currency');
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a BorderBook backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a BorderBook backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a BorderBook backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const settings: Settings = readSettings(r.settings);
  const rules: Rule[] = capped(list(r, 'rules'), MAX_RULES, readRule, 'rules');
  const trips: Trip[] = capped(list(r, 'trips'), MAX_TRIPS, readTrip, 'trips');
  const accounts: Account[] = capped(list(r, 'accounts'), MAX_ACCOUNTS, readAccount, 'accounts');
  const entries: BalanceEntry[] = capped(list(r, 'entries'), MAX_ENTRIES, readEntry, 'balances');
  const rates: Rate[] = capped(list(r, 'rates'), MAX_RATES, readRate, 'rates');
  const data: BackupData = { settings, rules, trips, accounts, entries, rates };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}
