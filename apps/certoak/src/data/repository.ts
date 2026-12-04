import * as SQLite from 'expo-sqlite';
import {
  makeCertification, makeCycle, makeEntry, openCycle, startNextCycle,
  type Backup, type Category, type Certification, type CreditEntry, type Cycle, type EntryStatus,
} from '../domain/certs';

type CertRow = {
  id: string; issuer: string; name: string; credential_id: string; earned_on: string | null;
  annual_min_quarters: number | null; fee_due: string | null; fee_minor: number | null; notes: string;
};
type CycleRow = { id: string; cert_id: string; start: string; end_date: string; required_quarters: number | null; closed_on: string | null };
type EntryRow = {
  id: string; cert_id: string; cycle_id: string; date: string; title: string; provider: string; category: Category;
  quarters: number; evidence: string; note: string; status: EntryStatus;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('certoak.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS certifications (
      id TEXT PRIMARY KEY NOT NULL,
      issuer TEXT NOT NULL,
      name TEXT NOT NULL,
      credential_id TEXT NOT NULL DEFAULT '',
      earned_on TEXT,
      annual_min_quarters INTEGER,
      fee_due TEXT,
      fee_minor INTEGER,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY NOT NULL,
      cert_id TEXT NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
      start TEXT NOT NULL,
      end_date TEXT NOT NULL,
      required_quarters INTEGER,
      closed_on TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS cycles_by_cert ON cycles(cert_id, start);
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY NOT NULL,
      cert_id TEXT NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
      cycle_id TEXT NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      quarters INTEGER NOT NULL CHECK (quarters > 0),
      evidence TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('logged', 'submitted')),
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS entries_by_cycle ON entries(cycle_id, date);
    CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    PRAGMA user_version = 1;
  `);
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

const toCert = (r: CertRow): Certification => makeCertification({
  id: r.id, issuer: r.issuer, name: r.name, credentialId: r.credential_id, earnedOn: r.earned_on,
  annualMinQuarters: r.annual_min_quarters, feeDue: r.fee_due, feeMinor: r.fee_minor, notes: r.notes,
});

const toCycle = (r: CycleRow): Cycle => makeCycle({
  id: r.id, certId: r.cert_id, start: r.start, end: r.end_date, requiredQuarters: r.required_quarters, closedOn: r.closed_on,
});

const toEntry = (r: EntryRow): CreditEntry => makeEntry({
  id: r.id, certId: r.cert_id, cycleId: r.cycle_id, date: r.date, title: r.title, provider: r.provider,
  category: r.category, quarters: r.quarters, evidence: r.evidence, note: r.note, status: r.status,
});

const CERT_INSERT = `INSERT INTO certifications (id, issuer, name, credential_id, earned_on, annual_min_quarters, fee_due, fee_minor, notes, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const certParams = (c: Certification, now: string) => [
  c.id, c.issuer, c.name, c.credentialId, c.earnedOn, c.annualMinQuarters, c.feeDue, c.feeMinor, c.notes, now, now,
];
const CYCLE_INSERT = 'INSERT INTO cycles (id, cert_id, start, end_date, required_quarters, closed_on, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)';
const cycleParams = (c: Cycle, now: string) => [c.id, c.certId, c.start, c.end, c.requiredQuarters, c.closedOn, now];
const ENTRY_INSERT = `INSERT INTO entries (id, cert_id, cycle_id, date, title, provider, category, quarters, evidence, note, status, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const entryParams = (e: CreditEntry, now: string) => [
  e.id, e.certId, e.cycleId, e.date, e.title, e.provider, e.category, e.quarters, e.evidence, e.note, e.status, now,
];

export async function listCertifications(): Promise<Certification[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<CertRow>(
    'SELECT id, issuer, name, credential_id, earned_on, annual_min_quarters, fee_due, fee_minor, notes FROM certifications ORDER BY created_at ASC',
  );
  return rows.map(toCert);
}

export async function listCycles(): Promise<Cycle[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<CycleRow>('SELECT id, cert_id, start, end_date, required_quarters, closed_on FROM cycles ORDER BY start ASC');
  return rows.map(toCycle);
}

export async function listEntries(): Promise<CreditEntry[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<EntryRow>(
    'SELECT id, cert_id, cycle_id, date, title, provider, category, quarters, evidence, note, status FROM entries ORDER BY date DESC',
  );
  return rows.map(toEntry);
}

/** Saves a certification together with its current (open) cycle in one transaction. */
export async function saveCertification(cert: Certification, current: Cycle): Promise<void> {
  const c = makeCertification(cert);
  const y = makeCycle({ ...current, closedOn: null });
  if (y.certId !== c.id) throw new RangeError('Cycle belongs to another certification');
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `${CERT_INSERT} ON CONFLICT(id) DO UPDATE SET issuer=excluded.issuer, name=excluded.name, credential_id=excluded.credential_id,
        earned_on=excluded.earned_on, annual_min_quarters=excluded.annual_min_quarters, fee_due=excluded.fee_due,
        fee_minor=excluded.fee_minor, notes=excluded.notes, updated_at=excluded.updated_at`,
      certParams(c, now),
    );
    await txn.runAsync(
      `${CYCLE_INSERT} ON CONFLICT(id) DO UPDATE SET start=excluded.start, end_date=excluded.end_date,
        required_quarters=excluded.required_quarters, updated_at=excluded.updated_at`,
      cycleParams(y, now),
    );
  });
}

/** Deletes a certification and, via cascade, all its cycles and entries. Callers must confirm with the user first. */
export async function deleteCertification(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM certifications WHERE id = ?', [id]);
}

/** Archives the open cycle and opens the next one. Entries are never touched. */
export async function startCycle(next: Cycle, today: string): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const rows = await txn.getAllAsync<CycleRow>(
      'SELECT id, cert_id, start, end_date, required_quarters, closed_on FROM cycles WHERE cert_id = ?', [next.certId],
    );
    const before = rows.map(toCycle);
    const after = startNextCycle(before, next, today);
    const closing = openCycle(next.certId, before);
    if (!closing) throw new RangeError('This certification has no open cycle');
    await txn.runAsync('UPDATE cycles SET closed_on = ?, updated_at = ? WHERE id = ?', [today, now, closing.id]);
    const created = after.find((c) => c.id === next.id);
    if (!created) throw new RangeError('The new cycle could not be created');
    await txn.runAsync(CYCLE_INSERT, cycleParams(created, now));
  });
}

export async function saveEntry(entry: CreditEntry): Promise<void> {
  const e = makeEntry(entry);
  const db = await getDB();
  await db.runAsync(
    `${ENTRY_INSERT} ON CONFLICT(id) DO UPDATE SET date=excluded.date, title=excluded.title, provider=excluded.provider,
      category=excluded.category, quarters=excluded.quarters, evidence=excluded.evidence, note=excluded.note,
      status=excluded.status, updated_at=excluded.updated_at`,
    entryParams(e, new Date().toISOString()),
  );
}

/** Callers must confirm with the user first. */
export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM entries');
    await txn.runAsync('DELETE FROM cycles');
    await txn.runAsync('DELETE FROM certifications');
    for (const c of backup.certifications) await txn.runAsync(CERT_INSERT, certParams(c, now));
    for (const y of backup.cycles) await txn.runAsync(CYCLE_INSERT, cycleParams(y, now));
    for (const e of backup.entries) await txn.runAsync(ENTRY_INSERT, entryParams(e, now));
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}

/** Removes every certification, cycle and entry. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM entries');
    await txn.runAsync('DELETE FROM cycles');
    await txn.runAsync('DELETE FROM certifications');
  });
}
