import * as SQLite from 'expo-sqlite';
import {
  assertValidUpdate, createQuote as buildQuote, deleteDraft, DEFAULT_SETTINGS, duplicateQuote as buildDuplicate, makeSettings, newId, nextQuoteNumber,
  type Backup, type NewQuote, type Quote, type Settings, type Tombstone,
} from '../domain/index.ts';
import {
  OPENING_INSERT, openingParams, QUOTE_INSERT, QUOTE_UPDATE, quoteParams, quoteUpdateParams, ROOM_INSERT, roomParams, toOpening, toQuote,
  toRoom, toTombstone,
} from './mappers';
import { SCHEMA, type OpeningRow, type QuoteRow, type RoomRow, type TombRow } from './schema';

const DB_NAME = 'paintbid.db';
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DB_NAME)
      .then(async (db) => { await db.execAsync(SCHEMA); return db; })
      .catch((error: unknown) => { databasePromise = null; throw error; });
  }
  return databasePromise;
}

const QUOTE_COLS = `id, number, prefix, customer_name, phone, address, currency, unit, discount_minor, tax_bps, labor_mode, hourly_minor,
  rate_walls, rate_ceiling, rate_trim, rate_door, rate_window, paint_coverage, paint_price, paint_markup_bps, status, created_on, sent_on,
  accepted_name, accepted_on, accepted_method, accepted_note, declined_on, declined_note, voided_on, void_reason, void_from`;
const ROOM_COLS = `id, quote_id, position, name, length_h, width_h, height_h, walls_on, walls_coats, ceiling_on, ceiling_coats, trim_on,
  trim_coats, doors_on, doors_coats, windows_on, windows_coats, trim_length_h, door_count, window_count, labor_minutes`;

type Reader = Pick<SQLite.SQLiteDatabase, 'getAllAsync' | 'getFirstAsync'>;
type Writer = Pick<SQLite.SQLiteDatabase, 'runAsync'>;

function group<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const row of rows) out.set(key(row), [...(out.get(key(row)) ?? []), row]);
  return out;
}

function assemble(quotes: readonly QuoteRow[], rooms: readonly RoomRow[], openings: readonly OpeningRow[]): Quote[] {
  const byRoom = group(openings, (o) => o.room_id);
  const byQuote = group(rooms, (r) => r.quote_id);
  return quotes.map((q) => toQuote(q, (byQuote.get(q.id) ?? []).map((r) => toRoom(r, (byRoom.get(r.id) ?? []).map(toOpening)))));
}

export async function listQuotes(): Promise<Quote[]> {
  const db = await getDB();
  const [quotes, rooms, openings] = await Promise.all([
    db.getAllAsync<QuoteRow>(`SELECT ${QUOTE_COLS} FROM quotes ORDER BY number`),
    db.getAllAsync<RoomRow>(`SELECT ${ROOM_COLS} FROM rooms ORDER BY quote_id, position`),
    db.getAllAsync<OpeningRow>('SELECT id, room_id, position, label, count, area_h FROM openings ORDER BY room_id, position'),
  ]);
  return assemble(quotes, rooms, openings);
}

export async function listTombstones(): Promise<Tombstone[]> {
  const db = await getDB();
  return (await db.getAllAsync<TombRow>('SELECT number, deleted_on FROM deleted_numbers ORDER BY number')).map(toTombstone);
}

async function readQuote(db: Reader, id: string): Promise<Quote | null> {
  const row = await db.getFirstAsync<QuoteRow>(`SELECT ${QUOTE_COLS} FROM quotes WHERE id = ?`, [id]);
  if (!row) return null;
  const rooms = await db.getAllAsync<RoomRow>(`SELECT ${ROOM_COLS} FROM rooms WHERE quote_id = ? ORDER BY position`, [id]);
  const openings = await db.getAllAsync<OpeningRow>(
    'SELECT id, room_id, position, label, count, area_h FROM openings WHERE room_id IN (SELECT id FROM rooms WHERE quote_id = ?) ORDER BY room_id, position', [id],
  );
  return assemble([row], rooms, openings)[0] ?? null;
}

async function writeRooms(txn: Writer, q: Quote): Promise<void> {
  for (const [i, room] of q.rooms.entries()) {
    await txn.runAsync(ROOM_INSERT, roomParams(q.id, room, i));
    for (const [j, o] of room.openings.entries()) await txn.runAsync(OPENING_INSERT, openingParams(room.id, o, j));
  }
}

async function readCounter(db: Reader): Promise<number> {
  const stored = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', ['next_number']);
  const quotes = await db.getFirstAsync<{ n: number | null }>('SELECT MAX(number) AS n FROM quotes');
  const tombs = await db.getFirstAsync<{ n: number | null }>('SELECT MAX(number) AS n FROM deleted_numbers');
  const parsed = Number(stored?.value ?? '1');
  return nextQuoteNumber(Number.isInteger(parsed) ? parsed : 1, quotes?.n ? [{ number: quotes.n }] : [], tombs?.n ? [{ number: tombs.n, deletedOn: '2000-01-01' }] : []);
}

async function writeCounter(txn: Writer, value: number): Promise<void> {
  await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['next_number', String(value)]);
}

/** The number the next quote will receive. Used for display only; the real number is taken inside the insert transaction. */
export async function peekNextNumber(): Promise<number> {
  return readCounter(await getDB());
}

/** Takes the next number, inserts the draft and advances the counter in one transaction. */
export async function createQuote(input: NewQuote, settings: Settings, today: string): Promise<Quote> {
  const db = await getDB();
  const now = new Date().toISOString();
  let saved: Quote | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const number = await readCounter(txn);
    const quote = buildQuote(settings.prefix, number, input, today);
    await txn.runAsync(QUOTE_INSERT, quoteParams(quote, now));
    await writeRooms(txn, quote);
    await writeCounter(txn, number + 1);
    saved = quote;
  });
  if (!saved) throw new Error('The quote could not be saved');
  return saved;
}

/** Copies a quote of any status into a new draft with the next number. */
export async function duplicateQuote(sourceId: string, settings: Settings, today: string): Promise<Quote> {
  const db = await getDB();
  const now = new Date().toISOString();
  let saved: Quote | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const source = await readQuote(txn, sourceId);
    if (!source) throw new RangeError('That quote no longer exists');
    const number = await readCounter(txn);
    const copy = buildDuplicate(source, newId('quote'), number, settings.prefix, today, (p) => newId(p));
    await txn.runAsync(QUOTE_INSERT, quoteParams(copy, now));
    await writeRooms(txn, copy);
    await writeCounter(txn, number + 1);
    saved = copy;
  });
  if (!saved) throw new Error('The quote could not be duplicated');
  return saved;
}

/** Saves an edited draft or a status change. The stored row is checked against the status rules first. */
export async function saveQuote(next: Quote): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const previous = await readQuote(txn, next.id);
    if (!previous) throw new RangeError('That quote no longer exists');
    assertValidUpdate(previous, next);
    await txn.runAsync(QUOTE_UPDATE, quoteUpdateParams(next, now));
    await txn.runAsync('DELETE FROM rooms WHERE quote_id = ?', [next.id]);
    await writeRooms(txn, next);
  });
}

/** Deletes a draft and records a tombstone so its number is never issued again. Callers must confirm first. */
export async function deleteDraftQuote(id: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const quote = await readQuote(txn, id);
    if (!quote) throw new RangeError('That quote no longer exists');
    const t = deleteDraft(quote, today);
    await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await txn.runAsync('DELETE FROM quotes WHERE id = ?', [id]);
  });
}

export async function loadSettings(): Promise<Settings> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', ['settings']);
  if (!row) return DEFAULT_SETTINGS;
  try { return makeSettings(JSON.parse(row.value) as Settings); } catch { return DEFAULT_SETTINGS; }
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['settings', JSON.stringify(makeSettings(settings))]);
}

/** Everything a backup needs, read in one pass. */
export async function readSnapshot(): Promise<{ settings: Settings; nextNumber: number; quotes: Quote[]; tombstones: Tombstone[] }> {
  const [settings, quotes, tombstones, nextNumber] = await Promise.all([loadSettings(), listQuotes(), listTombstones(), peekNextNumber()]);
  return { settings, nextNumber, quotes, tombstones };
}

/** Replaces everything with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM quotes');
    await txn.runAsync('DELETE FROM deleted_numbers');
    for (const q of backup.quotes) {
      await txn.runAsync(QUOTE_INSERT, quoteParams(q, now));
      await writeRooms(txn, q);
    }
    for (const t of backup.tombstones) await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['settings', JSON.stringify(backup.settings)]);
    await writeCounter(txn, backup.nextNumber);
  });
}

/**
 * Removes every quote, deleted-draft record and the saved business details. The number counter is kept so a
 * number is never reused, even after delete-all. Callers must confirm twice.
 */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const next = await readCounter(txn);
    await txn.runAsync('DELETE FROM quotes');
    await txn.runAsync('DELETE FROM deleted_numbers');
    await txn.runAsync('DELETE FROM preferences');
    await writeCounter(txn, next);
  });
}

/** Last resort for an unreadable database: deletes the file so the app can start clean. Callers offer a backup first. */
export async function resetDatabase(): Promise<void> {
  if (databasePromise) {
    try { (await databasePromise).closeSync(); } catch { /* the handle may already be unusable */ }
    databasePromise = null;
  }
  await SQLite.deleteDatabaseAsync(DB_NAME);
}
