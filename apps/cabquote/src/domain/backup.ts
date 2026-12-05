import { assertDateKey } from './dates.ts';
import { snapshotIsConsistent, paidMinor } from './invoice.ts';
import { formatInvoiceLabel } from './numbers.ts';
import { quoteTotals } from './quote.ts';
import {
  asRecord, list, num, readCustomer, readInvoice, readPayment, readPriceItem, readQuote, readSettings, str, type Rec,
} from './read.ts';
import type { Counters, Customer, Invoice, Payment, PriceItem, Quote, Settings, Tombstone } from './types.ts';
import { cleanId, makeCounters, makeTombstone } from './validate.ts';

export const BACKUP_FORMAT = 'cabquote-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;
export const MAX_BACKUP_CUSTOMERS = 5_000;
export const MAX_BACKUP_ITEMS = 500;
export const MAX_BACKUP_QUOTES = 10_000;
export const MAX_BACKUP_PAYMENTS = 30_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly counters: Counters;
  readonly customers: readonly Customer[];
  readonly priceItems: readonly PriceItem[];
  readonly quotes: readonly Quote[];
  readonly invoices: readonly Invoice[];
  readonly payments: readonly Payment[];
  readonly tombstones: readonly Tombstone[];
}

export type BackupData = Omit<Backup, 'format' | 'version' | 'exportedAt'>;

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly (string | number)[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function checkInvoice(inv: Invoice, quote: Quote | undefined): void {
  if (!quote || quote.status !== 'invoiced' || quote.invoiceId !== inv.id) throw new RangeError('An invoice does not match its quote');
  cleanId(inv.id);
  if (!Number.isSafeInteger(inv.number) || inv.number < 1) throw new RangeError('An invoice number is not valid');
  assertDateKey(inv.createdOn);
  if (!/^[A-Z0-9]{1,6}-\d{4,}$/.test(inv.label) || inv.label !== formatInvoiceLabel(inv.label.split('-')[0] ?? '', inv.number)) {
    throw new RangeError('An invoice number is not valid');
  }
  if (!snapshotIsConsistent(inv.snapshot)) throw new RangeError('An invoice total does not match its lines');
  const t = quoteTotals(quote);
  if (t.totalMinor !== inv.snapshot.totals.totalMinor) throw new RangeError('An invoice total does not match its quote');
}

function checkPayments(quotes: ReadonlyMap<string, Quote>, invoices: readonly Invoice[], payments: readonly Payment[]): void {
  for (const p of payments) {
    const quote = quotes.get(p.quoteId);
    if (!quote) throw new RangeError('A payment refers to a missing quote');
    if (quote.status !== 'accepted' && quote.status !== 'invoiced') throw new RangeError('A payment belongs to a quote that cannot hold money');
    if (quote.status === 'accepted' && (p.invoiceId !== null || p.kind !== 'deposit')) throw new RangeError('A payment does not match its quote');
    if (quote.status === 'invoiced' && p.invoiceId !== quote.invoiceId) throw new RangeError('A payment does not match its invoice');
  }
  for (const q of quotes.values()) {
    if (paidMinor(payments, q.id) > quoteTotals(q).totalMinor) throw new RangeError('Payments are more than a quote total');
  }
  for (const inv of invoices) {
    if (inv.voided && paidMinor(payments, inv.quoteId) > 0) throw new RangeError('A void invoice has payments');
  }
}

/** Whole-collection integrity: ids, numbers, counters, foreign keys, status rules and totals. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  assertUnique(d.customers.map((c) => c.id), 'customer ids');
  assertUnique(d.priceItems.map((c) => c.id), 'price item ids');
  assertUnique(d.quotes.map((q) => q.id), 'quote ids');
  assertUnique([...d.quotes.map((q) => q.number), ...d.tombstones.map((t) => t.number)], 'quote numbers');
  assertUnique(d.invoices.map((i) => i.id), 'invoice ids');
  assertUnique(d.invoices.map((i) => i.number), 'invoice numbers');
  assertUnique(d.invoices.map((i) => i.quoteId), 'invoice quotes');
  assertUnique(d.payments.map((p) => p.id), 'payment ids');
  const customers = new Set(d.customers.map((c) => c.id));
  const quotes = new Map(d.quotes.map((q) => [q.id, q] as const));
  if (d.quotes.some((q) => !customers.has(q.customerId))) throw new RangeError('A quote refers to a missing customer');
  const maxQuote = Math.max(0, ...d.quotes.map((q) => q.number), ...d.tombstones.map((t) => t.number));
  const maxInvoice = Math.max(0, ...d.invoices.map((i) => i.number));
  if (d.counters.nextQuote <= maxQuote || d.counters.nextInvoice <= maxInvoice) throw new RangeError('The number counters would reuse a number');
  for (const inv of d.invoices) {
    checkInvoice(inv, quotes.get(inv.quoteId));
    if (inv.snapshot.currency !== d.settings.currency) throw new RangeError('An invoice uses a different currency');
  }
  if (d.quotes.some((q) => q.status === 'invoiced' && !d.invoices.some((i) => i.id === q.invoiceId))) throw new RangeError('An invoiced quote has no invoice');
  checkPayments(quotes, d.invoices, d.payments);
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

function readCounters(r: Rec): Counters {
  const c = asRecord(r.counters, 'Counters');
  return makeCounters({ nextQuote: num(c, 'nextQuote'), nextInvoice: num(c, 'nextInvoice') });
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a CabQuote backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a CabQuote backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a CabQuote backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const data: BackupData = {
    settings: readSettings(r.settings), counters: readCounters(r),
    customers: capped(list(r, 'customers'), MAX_BACKUP_CUSTOMERS, readCustomer, 'customers'),
    priceItems: capped(list(r, 'priceItems'), MAX_BACKUP_ITEMS, readPriceItem, 'price items'),
    quotes: capped(list(r, 'quotes'), MAX_BACKUP_QUOTES, readQuote, 'quotes'),
    invoices: capped(list(r, 'invoices'), MAX_BACKUP_QUOTES, readInvoice, 'invoices'),
    payments: capped(list(r, 'payments'), MAX_BACKUP_PAYMENTS, readPayment, 'payments'),
    tombstones: capped(list(r, 'tombstones'), MAX_BACKUP_QUOTES, (t) => {
      const tr = asRecord(t, 'Deleted number');
      return makeTombstone({ number: num(tr, 'number'), deletedOn: str(tr, 'deletedOn') });
    }, 'deleted numbers'),
  };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}
