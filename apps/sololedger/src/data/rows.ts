import {
  DEFAULT_COUNTERS, makeCategory, makeEntry, makeQuarterEvent, makeRate, makeSettings,
  type Category, type Counters, type Entry, type EntryKind, type EntryStatus, type QuarterEvent, type QuarterEventKind, type Settings, type TaxMode, type TaxRate,
} from '../domain/index.ts';
import type { Txn } from './db';

/** Row shapes as stored, and the mappers between rows and validated domain records. */

export interface SettingsRow { business_name: string; currency: string; fiscal_start: number; setup_done: number; next_entry: number }
export interface RateRow { id: string; name: string; bps: number }
export interface CategoryRow { id: string; name: string }
export interface EntryRow {
  id: string; number: number; date: string; kind: EntryKind; description: string; category_id: string; amount_minor: number; tax_bps: number;
  tax_mode: TaxMode; method: string; note: string; status: EntryStatus; void_on: string | null; void_reason: string | null; adjusts_id: string | null;
}
export interface EventRow { id: string; quarter_start: string; kind: QuarterEventKind; on_date: string; reason: string }

export const ENTRY_COLUMNS = 'id, number, date, kind, description, category_id, amount_minor, tax_bps, tax_mode, method, note, status, void_on, void_reason, adjusts_id';

export const toSettings = (r: SettingsRow): Settings => makeSettings({
  businessName: r.business_name, currency: r.currency, fiscalStartMonth: r.fiscal_start, setupDone: r.setup_done === 1,
});
export const toCounters = (r: SettingsRow | null): Counters => (r ? { nextEntry: r.next_entry } : DEFAULT_COUNTERS);
export const toRate = (r: RateRow): TaxRate => makeRate({ id: r.id, name: r.name, bps: r.bps });
export const toCategory = (r: CategoryRow): Category => makeCategory({ id: r.id, name: r.name });
export const toEvent = (r: EventRow, fiscalStartMonth: number): QuarterEvent => makeQuarterEvent({
  id: r.id, quarterStart: r.quarter_start, kind: r.kind, on: r.on_date, reason: r.reason,
}, fiscalStartMonth);

export const toEntry = (r: EntryRow): Entry => makeEntry({
  id: r.id, number: r.number, date: r.date, kind: r.kind, description: r.description, categoryId: r.category_id, amountMinor: r.amount_minor,
  taxBps: r.tax_bps, taxMode: r.tax_mode, method: r.method, note: r.note, status: r.status,
  voided: r.void_on !== null && r.void_reason !== null ? { on: r.void_on, reason: r.void_reason } : null, adjustsId: r.adjusts_id,
});

export async function writeSettings(txn: Txn, s: Settings, counters: Counters): Promise<void> {
  await txn.runAsync(
    `INSERT INTO settings (id, business_name, currency, fiscal_start, setup_done, next_entry) VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET business_name=excluded.business_name, currency=excluded.currency, fiscal_start=excluded.fiscal_start,
       setup_done=excluded.setup_done, next_entry=excluded.next_entry`,
    [s.businessName, s.currency, s.fiscalStartMonth, s.setupDone ? 1 : 0, counters.nextEntry],
  );
}

export async function insertEntry(txn: Txn, e: Entry): Promise<void> {
  await txn.runAsync(
    `INSERT INTO entries (${ENTRY_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [e.id, e.number, e.date, e.kind, e.description, e.categoryId, e.amountMinor, e.taxBps, e.taxMode, e.method, e.note, e.status,
      e.voided?.on ?? null, e.voided?.reason ?? null, e.adjustsId],
  );
}

export async function insertEvent(txn: Txn, e: QuarterEvent): Promise<void> {
  await txn.runAsync('INSERT INTO quarter_events (id, quarter_start, kind, on_date, reason) VALUES (?, ?, ?, ?, ?)', [e.id, e.quarterStart, e.kind, e.on, e.reason]);
}
