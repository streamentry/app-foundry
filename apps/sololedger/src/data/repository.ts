import {
  assertIntegrity, closeQuarter, createEntry, DEFAULT_SETTINGS, editEntry, makeCategory, makeCounters, makeRate, makeSettings,
  mergeCounters, reopenQuarter, STARTER_CATEGORIES, voidEntry,
  type Backup, type BackupData, type Category, type Counters, type Entry, type LedgerContext, type QuarterEvent, type Settings, type TaxRate, type VoidRecord,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  ENTRY_COLUMNS, insertEntry, insertEvent, toCategory, toCounters, toEntry, toEvent, toRate, toSettings, writeSettings,
  type CategoryRow, type EntryRow, type EventRow, type RateRow, type SettingsRow,
} from './rows';

export interface Records extends BackupData {
  readonly settings: Settings;
}

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const settingsRow = await db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  const settings = settingsRow ? toSettings(settingsRow) : DEFAULT_SETTINGS;
  const [rates, categories, entries, events] = await Promise.all([
    db.getAllAsync<RateRow>('SELECT id, name, bps FROM rates ORDER BY position'),
    db.getAllAsync<CategoryRow>('SELECT id, name FROM categories ORDER BY position'),
    db.getAllAsync<EntryRow>(`SELECT ${ENTRY_COLUMNS} FROM entries ORDER BY date, number`),
    db.getAllAsync<EventRow>('SELECT id, quarter_start, kind, on_date, reason FROM quarter_events ORDER BY rowid'),
  ]);
  return {
    settings, counters: toCounters(settingsRow), rates: rates.map(toRate), categories: categories.map(toCategory),
    entries: entries.map(toEntry), quarterEvents: events.map((e) => toEvent(e, settings.fiscalStartMonth)),
  };
}

async function readState(txn: Txn): Promise<{ settings: Settings; counters: Counters; ctx: LedgerContext }> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  const settings = row ? toSettings(row) : DEFAULT_SETTINGS;
  const events = await txn.getAllAsync<EventRow>('SELECT id, quarter_start, kind, on_date, reason FROM quarter_events ORDER BY rowid');
  return {
    settings, counters: toCounters(row),
    ctx: { fiscalStartMonth: settings.fiscalStartMonth, events: events.map((e) => toEvent(e, settings.fiscalStartMonth)) },
  };
}

async function count(txn: Txn, sql: string): Promise<number> {
  return (await txn.getFirstAsync<{ n: number }>(sql))?.n ?? 0;
}

async function seedCategories(txn: Txn): Promise<void> {
  if ((await count(txn, 'SELECT COUNT(*) AS n FROM categories')) > 0) return;
  let position = 0;
  for (const c of STARTER_CATEGORIES) {
    await txn.runAsync('INSERT INTO categories (id, name, position) VALUES (?, ?, ?)', [c.id, c.name, position]);
    position += 1;
  }
}

/** Currency is locked once entries exist, and the start month once a quarter has been closed. */
export async function saveSettings(settings: Settings): Promise<void> {
  const next = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readState(txn);
    if (next.currency !== current.settings.currency && (await count(txn, 'SELECT COUNT(*) AS n FROM entries')) > 0) {
      throw new RangeError('The currency cannot change once you have entries. Totals are never mixed across currencies.');
    }
    if (next.fiscalStartMonth !== current.settings.fiscalStartMonth && current.ctx.events.length > 0) {
      throw new RangeError('The quarter start month cannot change once a quarter has been closed.');
    }
    await writeSettings(txn, next, current.counters);
  });
}

/** Finishes first run: saves the settings, seeds the starter categories and keeps the optional first rate, all or nothing. */
export async function completeSetup(settings: Settings, firstRate: TaxRate | null): Promise<void> {
  const next = makeSettings({ ...settings, setupDone: true });
  const rate = firstRate ? makeRate(firstRate) : null;
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readState(txn);
    await writeSettings(txn, next, current.counters);
    await seedCategories(txn);
    if (rate) await txn.runAsync('INSERT INTO rates (id, name, bps, position) VALUES (?, ?, ?, 0)', [rate.id, rate.name, rate.bps]);
  });
}

async function requireAdjusted(txn: Txn, id: string | null): Promise<void> {
  if (id === null) return;
  const found = await txn.getFirstAsync<{ id: string }>('SELECT id FROM entries WHERE id = ?', [id]);
  if (!found) throw new RangeError('The entry being adjusted is no longer in your records');
}

/** Takes the next entry number and saves the entry in one transaction. Returns the entry as stored. */
export async function saveNewEntry(draft: Entry): Promise<Entry> {
  const db = await getDB();
  let saved: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const { settings, counters, ctx } = await readState(txn);
    await requireAdjusted(txn, draft.adjustsId);
    const entry = createEntry({ ...draft, number: counters.nextEntry }, ctx);
    await insertEntry(txn, entry);
    await writeSettings(txn, settings, { nextEntry: counters.nextEntry + 1 });
    saved = entry;
  });
  if (!saved) throw new RangeError('The entry could not be saved');
  return saved;
}

/** Applies an edit to a stored, active entry in an open quarter. The check runs against the stored row, not the screen. */
export async function updateEntry(next: Entry): Promise<Entry> {
  const db = await getDB();
  let saved: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<EntryRow>(`SELECT ${ENTRY_COLUMNS} FROM entries WHERE id = ?`, [next.id]);
    if (!row) throw new RangeError('That entry is no longer in your records');
    const { ctx } = await readState(txn);
    const entry = editEntry(toEntry(row), next, ctx);
    await txn.runAsync(
      `UPDATE entries SET date=?, kind=?, description=?, category_id=?, amount_minor=?, tax_bps=?, tax_mode=?, method=?, note=? WHERE id=?`,
      [entry.date, entry.kind, entry.description, entry.categoryId, entry.amountMinor, entry.taxBps, entry.taxMode, entry.method, entry.note, entry.id],
    );
    saved = entry;
  });
  if (!saved) throw new RangeError('The entry could not be saved');
  return saved;
}

/** ACTIVE to VOID. The stored row must still be active and in an open quarter. */
export async function voidEntryRecord(id: string, record: VoidRecord): Promise<Entry> {
  const db = await getDB();
  let saved: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<EntryRow>(`SELECT ${ENTRY_COLUMNS} FROM entries WHERE id = ?`, [id]);
    if (!row) throw new RangeError('That entry is no longer in your records');
    const { ctx } = await readState(txn);
    const entry = voidEntry(toEntry(row), record, ctx);
    await txn.runAsync('UPDATE entries SET status = ?, void_on = ?, void_reason = ? WHERE id = ?', [entry.status, entry.voided?.on ?? null, entry.voided?.reason ?? null, id]);
    saved = entry;
  });
  if (!saved) throw new RangeError('The entry could not be voided');
  return saved;
}

export async function closeQuarterRecord(start: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const { ctx } = await readState(txn);
    await insertEvent(txn, closeQuarter(start, { ...ctx, today }));
  });
}

export async function reopenQuarterRecord(start: string, reason: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const { ctx } = await readState(txn);
    await insertEvent(txn, reopenQuarter(start, reason, { ...ctx, today }));
  });
}

export async function saveRate(rate: TaxRate): Promise<void> {
  const r = makeRate(rate);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const max = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM rates');
    await txn.runAsync(
      'INSERT INTO rates (id, name, bps, position) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, bps=excluded.bps',
      [r.id, r.name, r.bps, (max?.p ?? -1) + 1],
    );
  });
}

/** Past entries keep their own basis points, so deleting a rate changes none of them. */
export async function deleteRate(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM rates WHERE id = ?', [id]);
}

export async function saveCategory(category: Category): Promise<void> {
  const c = makeCategory(category);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const max = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM categories');
    await txn.runAsync(
      'INSERT INTO categories (id, name, position) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name',
      [c.id, c.name, (max?.p ?? -1) + 1],
    );
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const used = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM entries WHERE category_id = ?', [id]);
    if ((used?.n ?? 0) > 0) throw new RangeError('This category has entries. Move or void them first, or keep the category.');
    await txn.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  });
}

async function clearTables(txn: Txn): Promise<void> {
  // Child rows first and explicitly, so nothing depends on cascades inside the transaction.
  await txn.runAsync('UPDATE entries SET adjusts_id = NULL');
  for (const table of ['entries', 'quarter_events', 'categories', 'rates', 'settings']) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. The entry counter never goes backwards. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readState(txn);
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings), mergeCounters(current.counters, makeCounters(backup.counters)));
    let position = 0;
    for (const r of backup.rates) {
      await txn.runAsync('INSERT INTO rates (id, name, bps, position) VALUES (?, ?, ?, ?)', [r.id, r.name, r.bps, position]);
      position += 1;
    }
    position = 0;
    for (const c of backup.categories) {
      await txn.runAsync('INSERT INTO categories (id, name, position) VALUES (?, ?, ?)', [c.id, c.name, position]);
      position += 1;
    }
    for (const e of [...backup.entries].sort((a, b) => a.number - b.number)) await insertEntry(txn, e);
    for (const ev of backup.quarterEvents) await insertEvent(txn, ev as QuarterEvent);
  });
}

/** Removes every record, including settings and the counter. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'rates', 'categories', 'entries', 'quarter_events']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'sololedger-raw-rows', exportedAt: new Date().toISOString(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS entries; DROP TABLE IF EXISTS quarter_events; DROP TABLE IF EXISTS categories;
    DROP TABLE IF EXISTS rates; DROP TABLE IF EXISTS settings;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
