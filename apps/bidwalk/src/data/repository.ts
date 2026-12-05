import * as SQLite from 'expo-sqlite';
import {
  assertValidUpdate, createBid, deleteDraft, DEFAULT_SETTINGS, makeBid, makeSettings,
  type Bid, type NewBid, type ParsedBackup, type Settings, type Tombstone,
} from '../domain/index.ts';
import {
  BID_COLS, BID_INSERT, BID_UPDATE, bidInsertParams, bidUpdateParams, LINE_COLS, LINE_INSERT, lineParams, ROOM_COLS, ROOM_INSERT,
  roomParams, toBid, toLine, toRoom, toTombstone,
} from './mappers';
import { DB_NAME, SCHEMA, type BidRow, type LineRow, type RoomRow, type TombRow } from './schema';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DB_NAME)
      .then(async (db) => { await db.execAsync(SCHEMA); return db; })
      .catch((error: unknown) => { databasePromise = null; throw error; });
  }
  return databasePromise;
}

type Reader = Pick<SQLite.SQLiteDatabase, 'getAllAsync' | 'getFirstAsync'>;
type Writer = Pick<SQLite.SQLiteDatabase, 'runAsync' | 'getFirstAsync' | 'getAllAsync'>;

function assemble(bids: readonly BidRow[], rooms: readonly RoomRow[], lines: readonly LineRow[]): Bid[] {
  const linesByRoom = new Map<string, LineRow[]>();
  for (const l of lines) linesByRoom.set(l.room_id, [...(linesByRoom.get(l.room_id) ?? []), l]);
  const roomsByBid = new Map<string, RoomRow[]>();
  for (const r of rooms) roomsByBid.set(r.bid_id, [...(roomsByBid.get(r.bid_id) ?? []), r]);
  return bids.map((b) => toBid(b, (roomsByBid.get(b.id) ?? []).map((r) => toRoom(r, (linesByRoom.get(r.id) ?? []).map(toLine)))));
}

export async function listBids(): Promise<Bid[]> {
  const db = await getDB();
  const [bids, rooms, lines] = await Promise.all([
    db.getAllAsync<BidRow>(`SELECT ${BID_COLS} FROM bids ORDER BY number DESC`),
    db.getAllAsync<RoomRow>(`SELECT ${ROOM_COLS} FROM rooms ORDER BY bid_id, position`),
    db.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM lines ORDER BY room_id, position`),
  ]);
  return assemble(bids, rooms, lines);
}

async function readBid(db: Reader, id: string): Promise<Bid | null> {
  const row = await db.getFirstAsync<BidRow>(`SELECT ${BID_COLS} FROM bids WHERE id = ?`, [id]);
  if (!row) return null;
  const rooms = await db.getAllAsync<RoomRow>(`SELECT ${ROOM_COLS} FROM rooms WHERE bid_id = ? ORDER BY position`, [id]);
  const lines = await db.getAllAsync<LineRow>(
    `SELECT ${LINE_COLS} FROM lines WHERE room_id IN (SELECT id FROM rooms WHERE bid_id = ?) ORDER BY room_id, position`, [id],
  );
  return assemble([row], rooms, lines)[0] ?? null;
}

export async function listTombstones(): Promise<Tombstone[]> {
  const db = await getDB();
  return (await db.getAllAsync<TombRow>('SELECT number, deleted_on FROM deleted_numbers ORDER BY number')).map(toTombstone);
}

export async function loadNextNumber(): Promise<number> {
  const raw = await getPreference('next_bid_number');
  const n = raw === null ? 1 : Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

async function writeRooms(txn: Writer, bid: Bid): Promise<void> {
  for (const [ri, room] of bid.rooms.entries()) {
    await txn.runAsync(ROOM_INSERT, roomParams(bid.id, room, ri));
    for (const [li, line] of room.lines.entries()) await txn.runAsync(LINE_INSERT, lineParams(room.id, line, li));
  }
}

/**
 * Deletes a bid's rooms and lines explicitly. The transaction runs on its own connection, where `PRAGMA foreign_keys`
 * is not guaranteed to be ON, so ON DELETE CASCADE is not relied on.
 */
async function deleteChildren(txn: Writer, bidId: string): Promise<void> {
  await txn.runAsync('DELETE FROM lines WHERE room_id IN (SELECT id FROM rooms WHERE bid_id = ?)', [bidId]);
  await txn.runAsync('DELETE FROM rooms WHERE bid_id = ?', [bidId]);
}

async function deleteAllBids(txn: Writer): Promise<void> {
  await txn.runAsync('DELETE FROM lines');
  await txn.runAsync('DELETE FROM rooms');
  await txn.runAsync('DELETE FROM bids');
}

/** Takes the next number from the counter and inserts the draft in one transaction. Returns the saved bid. */
export async function createNewBid(input: NewBid, today: string): Promise<Bid> {
  const db = await getDB();
  const now = new Date().toISOString();
  let saved: Bid | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', ['next_bid_number']);
    const counter = stored ? Number(stored.value) : 1;
    const taken = await txn.getFirstAsync<{ n: number }>('SELECT MAX(n) AS n FROM (SELECT MAX(number) AS n FROM bids UNION ALL SELECT MAX(number) AS n FROM deleted_numbers)');
    const floor = (taken?.n ?? 0) + 1;
    const { bid, nextNumber } = createBid(Math.max(counter, floor), input, today);
    await txn.runAsync(BID_INSERT, bidInsertParams(bid, now));
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['next_bid_number', String(nextNumber)]);
    saved = bid;
  });
  if (!saved) throw new Error('The bid could not be saved');
  return saved;
}

/** Saves an edited bid, a status change or a selection. The stored bid is checked against the status rules first. */
export async function saveBid(next: Bid): Promise<Bid> {
  const db = await getDB();
  const now = new Date().toISOString();
  const normalized = makeBid(next);
  await db.withExclusiveTransactionAsync(async (txn) => {
    const previous = await readBid(txn, next.id);
    if (!previous) throw new RangeError('That bid no longer exists');
    assertValidUpdate(previous, normalized);
    await txn.runAsync(BID_UPDATE, bidUpdateParams(normalized, now));
    await deleteChildren(txn, next.id);
    await writeRooms(txn, normalized);
  });
  return normalized;
}

/** Deletes a draft and records its number so it is never issued again. Callers must confirm first. */
export async function deleteDraftBid(id: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const bid = await readBid(txn, id);
    if (!bid) throw new RangeError('That bid no longer exists');
    const t = deleteDraft(bid, today);
    await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await deleteChildren(txn, id);
    await txn.runAsync('DELETE FROM bids WHERE id = ?', [id]);
  });
}

export async function loadSettings(): Promise<Settings> {
  const raw = await getPreference('settings');
  if (!raw) return DEFAULT_SETTINGS;
  try { return makeSettings(JSON.parse(raw) as Settings); } catch { return DEFAULT_SETTINGS; }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await setPreference('settings', JSON.stringify(makeSettings(settings)));
}

async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}

/** Replaces everything with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: ParsedBackup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await deleteAllBids(txn);
    await txn.runAsync('DELETE FROM deleted_numbers');
    for (const bid of backup.bids) {
      await txn.runAsync(BID_INSERT, bidInsertParams(bid, now));
      await writeRooms(txn, bid);
    }
    for (const t of backup.tombstones) await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['settings', JSON.stringify(backup.settings)]);
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['next_bid_number', String(backup.nextBidNumber)]);
  });
}

/** Removes every bid, number history and the saved business details. Callers must confirm twice. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await deleteAllBids(txn);
    await txn.runAsync('DELETE FROM deleted_numbers');
    await txn.runAsync('DELETE FROM preferences');
  });
}

/** Closes and deletes the database file. Only the recovery screen calls this, after a backup offer and a confirmation. */
export async function resetDatabase(): Promise<void> {
  if (databasePromise) {
    try { (await databasePromise).closeSync(); } catch { /* the handle may already be unusable */ }
  }
  databasePromise = null;
  await SQLite.deleteDatabaseAsync(DB_NAME);
}
