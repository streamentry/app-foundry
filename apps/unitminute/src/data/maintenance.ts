import {
  assertIntegrity, makeCounters, makeSettings, mergeCounters, type Backup, type BackupData,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  SEGMENT_COLUMNS, SESSION_COLUMNS, insertClaim, insertSession, toClaim, toCounters, toLabel, toSession, toSettings, writeSettings,
  type ClaimRow, type LabelRow, type SegmentRow, type SessionRow, type SettingsRow,
} from './rows';

const TABLES = ['claims', 'segments', 'sessions', 'labels', 'preferences', 'settings'] as const;

/** Every record, for backup and CSV. Reads all sessions, so it is used only on a user action. */
export async function loadEverything(): Promise<BackupData> {
  const db = await getDB();
  const [settingsRow, labels, sessions, segments, claims] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1'),
    db.getAllAsync<LabelRow>('SELECT id, code, timed FROM labels ORDER BY position'),
    db.getAllAsync<SessionRow>(`SELECT ${SESSION_COLUMNS} FROM sessions ORDER BY number`),
    db.getAllAsync<SegmentRow>(`SELECT ${SEGMENT_COLUMNS} FROM segments ORDER BY session_id, position`),
    db.getAllAsync<ClaimRow>('SELECT * FROM claims ORDER BY submitted_on, id'),
  ]);
  const bySession = new Map<string, SegmentRow[]>();
  for (const s of segments) bySession.set(s.session_id, [...(bySession.get(s.session_id) ?? []), s]);
  return {
    settings: toSettings(settingsRow), counters: toCounters(settingsRow), labels: labels.map(toLabel),
    sessions: sessions.map((r) => toSession(r, bySession.get(r.id) ?? [])), claims: claims.map(toClaim),
  };
}

async function clearTables(txn: Txn): Promise<void> {
  for (const table of TABLES) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. The session counter never goes backwards. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
    const counters = mergeCounters(toCounters(row), makeCounters(backup.counters));
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings), counters);
    let position = 0;
    for (const l of backup.labels) {
      await txn.runAsync('INSERT INTO labels (id, code, timed, position) VALUES (?, ?, ?, ?)', [l.id, l.code, l.timed ? 1 : 0, position]);
      position += 1;
    }
    const originalsFirst = [...backup.sessions].sort((a, b) => a.number - b.number);
    for (const s of originalsFirst) await insertSession(txn, s);
    for (const c of backup.claims) await insertClaim(txn, c);
  });
}

/** Removes every record, including labels, settings and the session counter. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'labels', 'sessions', 'segments', 'claims']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'unitminute-raw-rows', exportedAt: new Date().toISOString(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS claims; DROP TABLE IF EXISTS segments; DROP TABLE IF EXISTS sessions; DROP TABLE IF EXISTS labels;
    DROP TABLE IF EXISTS preferences; DROP TABLE IF EXISTS settings;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
