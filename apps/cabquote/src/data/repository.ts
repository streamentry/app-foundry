import {
  assertIntegrity, assertStatusTransition, buildInvoice, copyAsNewDraft, DEFAULT_SETTINGS, makeCounters, makeCustomer, makePriceItem,
  makeSettings, makeQuote, mergeCounters, makeVoid, newId, newQuote, recordPayment, takeQuoteNumber, voidInvoice,
  type Backup, type BackupData, type Counters, type Customer, type Payment, type PriceItem, type Quote, type QuoteStatus, type Settings,
  type VoidRecord,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  insertCustomer, insertInvoice, insertLines, insertPayment, insertQuote, toCounters, toCustomer, toInvoice, toItem, toPayment, toQuote,
  toSettings, toTombstone, writeSettings,
  type CustomerRow, type InvoiceRow, type ItemRow, type LineRow, type PaymentRow, type QuoteRow, type SettingsRow,
} from './rows';

export interface Records extends BackupData {
  readonly settings: Settings;
}

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const [settingsRow, customers, items, quotes, lines, invoices, payments, tombstones] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1'),
    db.getAllAsync<CustomerRow>('SELECT id, name, phone, email, address FROM customers ORDER BY name COLLATE NOCASE'),
    db.getAllAsync<ItemRow>('SELECT id, name, kind, unit, price_minor FROM price_items ORDER BY position'),
    db.getAllAsync<QuoteRow>('SELECT * FROM quotes ORDER BY number'),
    db.getAllAsync<LineRow>('SELECT id, quote_id, kind, description, qty_hundredths, unit, unit_price_minor FROM quote_lines ORDER BY quote_id, position'),
    db.getAllAsync<InvoiceRow>('SELECT * FROM invoices ORDER BY number'),
    db.getAllAsync<PaymentRow>('SELECT * FROM payments ORDER BY date, id'),
    db.getAllAsync<{ number: number; deleted_on: string }>('SELECT number, deleted_on FROM tombstones ORDER BY number'),
  ]);
  const byQuote = new Map<string, LineRow[]>();
  for (const l of lines) byQuote.set(l.quote_id, [...(byQuote.get(l.quote_id) ?? []), l]);
  return {
    settings: settingsRow ? toSettings(settingsRow) : DEFAULT_SETTINGS,
    counters: toCounters(settingsRow),
    customers: customers.map(toCustomer),
    priceItems: items.map(toItem),
    quotes: quotes.map((q) => toQuote(q, byQuote.get(q.id) ?? [])),
    invoices: invoices.map(toInvoice),
    payments: payments.map(toPayment),
    tombstones: tombstones.map(toTombstone),
  };
}

const nowIso = (): string => new Date().toISOString();

async function readCounters(txn: Txn): Promise<{ settings: Settings; counters: Counters }> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  return { settings: row ? toSettings(row) : DEFAULT_SETTINGS, counters: toCounters(row) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  const s = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readCounters(txn);
    const quoteCount = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM quotes');
    if ((quoteCount?.n ?? 0) > 0 && s.currency !== current.settings.currency) {
      throw new RangeError('The currency cannot change once you have quotes. Totals are never mixed across currencies.');
    }
    await writeSettings(txn, s, current.counters);
  });
}

export async function saveCustomer(customer: Customer): Promise<void> {
  const c = makeCustomer(customer);
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => insertCustomer(txn, c, nowIso()));
}

export interface NewQuoteRequest {
  readonly customer: Customer;
  readonly jobAddress: string;
  readonly title: string;
  readonly today: string;
}

/** Saves the customer (new or existing), takes the next quote number and creates the draft in one transaction. */
export async function createQuote(request: NewQuoteRequest): Promise<string> {
  const customer = makeCustomer(request.customer);
  const db = await getDB();
  let id = '';
  await db.withExclusiveTransactionAsync(async (txn) => {
    const { settings, counters } = await readCounters(txn);
    const taken = takeQuoteNumber(counters);
    id = newId('q');
    await insertCustomer(txn, customer, nowIso());
    const draft = newQuote({ id, number: taken.number, customerId: customer.id, jobAddress: request.jobAddress, title: request.title, createdOn: request.today });
    await insertQuote(txn, draft);
    await writeSettings(txn, settings, taken.counters);
  });
  return id;
}

/** Writes a quote. Lines are replaced only while the stored quote is a draft; afterwards they are never touched. */
export async function saveQuote(next: Quote): Promise<void> {
  const q = makeQuote(next);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<{ status: string }>('SELECT status FROM quotes WHERE id = ?', [q.id]);
    if (!stored) throw new RangeError('That quote is no longer in your records');
    if (stored.status === 'invoiced' || stored.status === 'void') throw new RangeError('This quote can no longer be changed');
    assertStatusTransition(stored.status as QuoteStatus, q.status);
    if (q.status === 'void' && stored.status !== 'void') {
      const held = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM payments WHERE quote_id = ?', [q.id]);
      if ((held?.n ?? 0) > 0) throw new RangeError('Remove the recorded deposits before voiding this quote');
    }
    const a = q.acceptance;
    await txn.runAsync(
      `UPDATE quotes SET customer_id=?, job_address=?, title=?, status=?, discount_minor=?, tax_bps=?, notes=?, sent_on=?, declined_on=?,
        accepted_name=?, accepted_on=?, accepted_method=?, accepted_note=?, void_on=?, void_reason=?, invoice_id=? WHERE id=?`,
      [q.customerId, q.jobAddress, q.title, q.status, q.discountMinor, q.taxBps, q.notes, q.sentOn, q.declinedOn,
        a?.name ?? null, a?.date ?? null, a?.method ?? null, a?.note ?? null, q.voided?.on ?? null, q.voided?.reason ?? null, q.invoiceId, q.id],
    );
    if (stored.status === 'draft') {
      await txn.runAsync('DELETE FROM quote_lines WHERE quote_id = ?', [q.id]);
      await insertLines(txn, q);
    }
  });
}

/** Deletes a draft and keeps its number as a visible gap. Callers must confirm with the user first. */
export async function deleteDraft(id: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<{ status: string; number: number }>('SELECT status, number FROM quotes WHERE id = ?', [id]);
    if (!row) return;
    if (row.status !== 'draft') throw new RangeError('Only a draft can be deleted. Void the quote instead.');
    await txn.runAsync('INSERT INTO tombstones (number, deleted_on) VALUES (?, ?)', [row.number, today]);
    await txn.runAsync('DELETE FROM quotes WHERE id = ?', [id]);
  });
}

export async function copyQuote(sourceId: string, today: string): Promise<string> {
  const db = await getDB();
  let id = '';
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<QuoteRow>('SELECT * FROM quotes WHERE id = ?', [sourceId]);
    if (!row) throw new RangeError('That quote is no longer in your records');
    const lines = await txn.getAllAsync<LineRow>('SELECT id, quote_id, kind, description, qty_hundredths, unit, unit_price_minor FROM quote_lines WHERE quote_id = ? ORDER BY position', [sourceId]);
    const { settings, counters } = await readCounters(txn);
    const taken = takeQuoteNumber(counters);
    id = newId('q');
    await insertQuote(txn, copyAsNewDraft(toQuote(row, lines), { id, number: taken.number, createdOn: today }));
    await writeSettings(txn, settings, taken.counters);
  });
  return id;
}

/** Makes the invoice from an accepted quote, moves its deposits onto it and advances the invoice counter, all or nothing. */
export async function createInvoice(quoteId: string, today: string): Promise<string> {
  const db = await getDB();
  const invoiceId = newId('i');
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<QuoteRow>('SELECT * FROM quotes WHERE id = ?', [quoteId]);
    if (!row) throw new RangeError('That quote is no longer in your records');
    const lines = await txn.getAllAsync<LineRow>('SELECT id, quote_id, kind, description, qty_hundredths, unit, unit_price_minor FROM quote_lines WHERE quote_id = ? ORDER BY position', [quoteId]);
    const customerRow = await txn.getFirstAsync<CustomerRow>('SELECT id, name, phone, email, address FROM customers WHERE id = ?', [row.customer_id]);
    if (!customerRow) throw new RangeError('The customer is missing');
    const { settings, counters } = await readCounters(txn);
    const result = buildInvoice({ invoiceId, quote: toQuote(row, lines), customer: toCustomer(customerRow), settings, counters, today });
    await insertInvoice(txn, result.invoice);
    await txn.runAsync('UPDATE quotes SET status = ?, invoice_id = ? WHERE id = ?', [result.quote.status, result.invoice.id, quoteId]);
    await txn.runAsync('UPDATE payments SET invoice_id = ? WHERE quote_id = ? AND invoice_id IS NULL', [invoiceId, quoteId]);
    await writeSettings(txn, settings, result.counters);
  });
  return invoiceId;
}

export async function voidInvoiceRecord(invoiceId: string, record: VoidRecord): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<InvoiceRow>('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    if (!row) throw new RangeError('That invoice is no longer in your records');
    const payments = (await txn.getAllAsync<PaymentRow>('SELECT * FROM payments WHERE quote_id = ?', [row.quote_id])).map(toPayment);
    const voided = voidInvoice(toInvoice(row), makeVoid(record), payments);
    await txn.runAsync('UPDATE invoices SET void_on = ?, void_reason = ? WHERE id = ?', [voided.voided?.on ?? null, voided.voided?.reason ?? null, invoiceId]);
  });
}

/** Records a deposit or payment after checking it against the quote or invoice balance inside the transaction. */
export async function addPayment(payment: Payment, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const quoteRow = await txn.getFirstAsync<QuoteRow>('SELECT * FROM quotes WHERE id = ?', [payment.quoteId]);
    if (!quoteRow) throw new RangeError('That quote is no longer in your records');
    const invoiceRow = await txn.getFirstAsync<InvoiceRow>('SELECT * FROM invoices WHERE quote_id = ?', [payment.quoteId]);
    const existing = (await txn.getAllAsync<PaymentRow>('SELECT * FROM payments WHERE quote_id = ?', [payment.quoteId])).map(toPayment);
    const lines = await txn.getAllAsync<LineRow>('SELECT id, quote_id, kind, description, qty_hundredths, unit, unit_price_minor FROM quote_lines WHERE quote_id = ?', [payment.quoteId]);
    const checked = recordPayment(payment, { quote: toQuote(quoteRow, lines), invoice: invoiceRow ? toInvoice(invoiceRow) : null, payments: existing, today });
    await insertPayment(txn, checked);
  });
}

/** Callers must confirm with the user first. */
export async function deletePayment(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM payments WHERE id = ?', [id]);
}

export async function savePriceItem(item: PriceItem): Promise<void> {
  const i = makePriceItem(item);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const max = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM price_items');
    await txn.runAsync(
      `INSERT INTO price_items (id, name, kind, unit, price_minor, position) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, unit=excluded.unit, price_minor=excluded.price_minor`,
      [i.id, i.name, i.kind, i.unit, i.priceMinor, (max?.p ?? -1) + 1],
    );
  });
}

export async function deletePriceItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM price_items WHERE id = ?', [id]);
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string | null): Promise<void> {
  const db = await getDB();
  if (value === null) {
    await db.runAsync('DELETE FROM preferences WHERE key = ?', [key]);
    return;
  }
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}

async function clearTables(txn: Txn): Promise<void> {
  for (const table of ['payments', 'invoices', 'quote_lines', 'quotes', 'customers', 'tombstones', 'price_items', 'preferences', 'settings']) {
    await txn.runAsync(`DELETE FROM ${table}`);
  }
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. Number counters never go backwards. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  const now = nowIso();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readCounters(txn);
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings), mergeCounters(current.counters, makeCounters(backup.counters)));
    for (const c of backup.customers) await insertCustomer(txn, c, now);
    let position = 0;
    for (const i of backup.priceItems) {
      await txn.runAsync('INSERT INTO price_items (id, name, kind, unit, price_minor, position) VALUES (?, ?, ?, ?, ?, ?)', [i.id, i.name, i.kind, i.unit, i.priceMinor, position]);
      position += 1;
    }
    for (const q of backup.quotes) await insertQuote(txn, q);
    for (const t of backup.tombstones) await txn.runAsync('INSERT INTO tombstones (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    for (const i of backup.invoices) await insertInvoice(txn, i);
    for (const p of backup.payments) await insertPayment(txn, p);
  });
}

/** Removes every record, including business details and counters. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'customers', 'price_items', 'quotes', 'quote_lines', 'tombstones', 'invoices', 'payments']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'cabquote-raw-rows', exportedAt: nowIso(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS payments; DROP TABLE IF EXISTS invoices; DROP TABLE IF EXISTS quote_lines; DROP TABLE IF EXISTS quotes;
    DROP TABLE IF EXISTS customers; DROP TABLE IF EXISTS tombstones; DROP TABLE IF EXISTS price_items; DROP TABLE IF EXISTS settings;
    DROP TABLE IF EXISTS preferences;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
