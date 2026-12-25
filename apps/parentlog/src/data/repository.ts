import {
  applyEdit, assertIntegrity, buildEntry, makeCounters, makeSettings, mergeCounters, newId, takeSeq, transitionReimbursement, withdrawEntry,
  DEFAULT_COUNTERS, DEFAULT_SETTINGS, type Backup, type BackupData, type Counters, type Entry, type EntryInput, type Reimbursement, type Settings,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  entryBody, insertEntry, insertRevision, toCounters, toEntry, toSettings, writeSettings, type EntryRow, type RevisionRow, type SettingsRow,
} from './rows';

export interface Records extends BackupData {
  readonly settings: Settings;
}

export const EMPTY_RECORDS: Records = { settings: DEFAULT_SETTINGS, counters: DEFAULT_COUNTERS, entries: [] };

function groupRevisions(rows: readonly RevisionRow[]): Map<string, RevisionRow[]> {
  const byEntry = new Map<string, RevisionRow[]>();
  for (const r of rows) byEntry.set(r.entry_id, [...(byEntry.get(r.entry_id) ?? []), r]);
  return byEntry;
}

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const [settingsRow, entryRows, revisionRows] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1'),
    db.getAllAsync<EntryRow>('SELECT * FROM entries ORDER BY occurred_at, seq'),
    db.getAllAsync<RevisionRow>('SELECT * FROM revisions ORDER BY entry_id, n'),
  ]);
  const revisions = groupRevisions(revisionRows);
  return {
    settings: toSettings(settingsRow), counters: toCounters(settingsRow),
    entries: entryRows.map((row) => toEntry(row, revisions.get(row.id) ?? [])),
  };
}

const nowIso = (): string => new Date().toISOString();

async function readSettingsRow(txn: Txn): Promise<{ settings: Settings; counters: Counters }> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  return { settings: toSettings(row), counters: toCounters(row) };
}

async function readEntryRow(txn: Txn, id: string): Promise<Entry> {
  const row = await txn.getFirstAsync<EntryRow>('SELECT * FROM entries WHERE id = ?', [id]);
  if (!row) throw new RangeError('That entry is no longer in your records');
  const revisions = await txn.getAllAsync<RevisionRow>('SELECT * FROM revisions WHERE entry_id = ? ORDER BY n', [id]);
  return toEntry(row, revisions);
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const s = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readSettingsRow(txn);
    const expenses = await txn.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM entries WHERE kind = 'expense'");
    if ((expenses?.n ?? 0) > 0 && s.currency !== current.settings.currency) {
      throw new RangeError('The currency cannot change once you have expenses. Totals are never mixed across currencies.');
    }
    await writeSettings(txn, s, current.counters);
  });
  return s;
}

/** Takes the next entry number and stores the new entry in one transaction. Returns the entry as stored. */
export async function createEntry(input: EntryInput): Promise<Entry> {
  const db = await getDB();
  let created: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const { settings, counters } = await readSettingsRow(txn);
    const taken = takeSeq(counters);
    created = buildEntry(input, { id: newId('e'), seq: taken.seq, now: new Date(), graceMinutes: settings.graceMinutes });
    await insertEntry(txn, created);
    await writeSettings(txn, settings, taken.counters);
  });
  if (!created) throw new RangeError('The entry could not be saved');
  return created;
}

/** Edits against the stored row inside the transaction. Changed fields become a new revision; the original stays. */
export async function editEntry(id: string, input: EntryInput): Promise<Entry> {
  const db = await getDB();
  let result: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readEntryRow(txn, id);
    const edit = applyEdit(stored, input, new Date());
    result = edit.entry;
    if (!edit.changed) return;
    await txn.runAsync('UPDATE entries SET occurred_at = ?, utc_offset_min = ?, body = ? WHERE id = ?', [edit.entry.occurredAt, edit.entry.utcOffsetMin, entryBody(edit.entry), id]);
    const added = edit.entry.revisions[edit.entry.revisions.length - 1];
    if (added) await insertRevision(txn, id, added);
  });
  if (!result) throw new RangeError('The entry could not be saved');
  return result;
}

/** Checks the step against the stored reimbursement status inside the transaction, then records it as a revision. */
export async function setReimbursement(id: string, to: Reimbursement): Promise<Entry> {
  const db = await getDB();
  let result: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readEntryRow(txn, id);
    const next = transitionReimbursement(stored, to, new Date());
    result = next;
    await txn.runAsync('UPDATE entries SET body = ? WHERE id = ?', [entryBody(next), id]);
    const added = next.revisions[next.revisions.length - 1];
    if (added) await insertRevision(txn, id, added);
  });
  if (!result) throw new RangeError('The entry could not be saved');
  return result;
}

/** Marks the entry withdrawn. It is never removed from the log. Callers must confirm with the user first. */
export async function withdraw(id: string, reason: string): Promise<Entry> {
  const db = await getDB();
  let result: Entry | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readEntryRow(txn, id);
    const next = withdrawEntry(stored, reason, new Date());
    result = next;
    await txn.runAsync('UPDATE entries SET withdrawn_at = ?, withdrawn_reason = ? WHERE id = ?', [next.withdrawn?.at ?? null, next.withdrawn?.reason ?? null, id]);
  });
  if (!result) throw new RangeError('The entry could not be saved');
  return result;
}

async function clearTables(txn: Txn): Promise<void> {
  for (const table of ['revisions', 'entries', 'settings']) {
    await txn.runAsync(`DELETE FROM ${table}`);
  }
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. The counter never goes backwards. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readSettingsRow(txn);
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings), mergeCounters(current.counters, makeCounters(backup.counters)));
    for (const e of backup.entries) await insertEntry(txn, e);
  });
}

/** Removes every record, including settings and the number counter. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearTables(txn);
    await txn.runAsync('DELETE FROM meta');
  });
}

/** When the owner last saved a backup file. Null until the first one. Stored outside the records themselves. */
export async function readLastBackupAt(): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'lastBackupAt'");
  return row?.value ?? null;
}

export async function writeLastBackupAt(iso: string): Promise<void> {
  const db = await getDB();
  await db.runAsync("INSERT INTO meta (key, value) VALUES ('lastBackupAt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [iso]);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'entries', 'revisions']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'parentlog-raw-rows', exportedAt: nowIso(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS revisions; DROP TABLE IF EXISTS entries; DROP TABLE IF EXISTS settings; DROP TABLE IF EXISTS meta;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
