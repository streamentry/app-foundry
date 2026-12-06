import {
  assertIntegrity, canEditCharge, DEFAULT_SETTINGS, makeActionItem, makeChild, makeClaim, makeIncident, makeMeeting, makeSettings, newId, applyIncidentEdit,
  type ActionItem, type Backup, type Child, type Claim, type Incident, type Meeting, type Records, type Settings,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  insertAction, insertChild, insertClaim, insertIncident, insertMeeting, toAction, toChild, toClaim, toIncident, toMeeting, toSettings,
  updateAction, updateClaim, updateIncident, writeSettings,
  type ActionRow, type ChildRow, type ClaimRow, type IncidentRow, type MeetingRow, type SettingsRow,
} from './rows';

const nowIso = (): string => new Date().toISOString();
const TABLES = ['actions', 'meetings', 'incidents', 'claims', 'children', 'preferences', 'settings'] as const;

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const [settingsRow, children, meetings, actions, incidents, claims] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT currency, setup_done FROM settings WHERE id = 1'),
    db.getAllAsync<ChildRow>('SELECT id, name FROM children ORDER BY created_at, id'),
    db.getAllAsync<MeetingRow>('SELECT id, child_id, date, type, attendees, notes FROM meetings ORDER BY date DESC, id DESC'),
    db.getAllAsync<ActionRow>('SELECT id, meeting_id, text, owner_role, due_on, status, resolved_on, drop_reason FROM actions ORDER BY meeting_id, position'),
    db.getAllAsync<IncidentRow>('SELECT * FROM incidents ORDER BY date DESC, time DESC, id DESC'),
    db.getAllAsync<ClaimRow>('SELECT * FROM claims ORDER BY service_on DESC, id DESC'),
  ]);
  const byMeeting = new Map<string, ActionRow[]>();
  for (const a of actions) byMeeting.set(a.meeting_id, [...(byMeeting.get(a.meeting_id) ?? []), a]);
  return {
    settings: settingsRow ? toSettings(settingsRow) : DEFAULT_SETTINGS,
    children: children.map(toChild),
    meetings: meetings.map((m) => toMeeting(m, byMeeting.get(m.id) ?? [])),
    incidents: incidents.map(toIncident),
    claims: claims.map(toClaim),
  };
}

async function readSettings(txn: Txn): Promise<Settings> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT currency, setup_done FROM settings WHERE id = 1');
  return row ? toSettings(row) : DEFAULT_SETTINGS;
}

async function assertChild(txn: Txn, id: string): Promise<void> {
  const row = await txn.getFirstAsync<{ id: string }>('SELECT id FROM children WHERE id = ?', [id]);
  if (!row) throw new RangeError('That child is no longer in your binder');
}

/** First run: saves the currency and the first child together. Returns the child's id. */
export async function completeSetup(name: string, currency: string): Promise<string> {
  const settings = makeSettings({ currency, setupDone: true });
  const child = makeChild({ id: newId('ch'), name });
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await insertChild(txn, child, nowIso());
    await writeSettings(txn, settings);
  });
  return child.id;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const s = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readSettings(txn);
    const held = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM claims');
    if ((held?.n ?? 0) > 0 && s.currency !== current.currency) {
      throw new RangeError('The currency cannot change once you have claims. Totals are never mixed across currencies.');
    }
    await writeSettings(txn, s);
  });
}

export async function saveChild(child: Child): Promise<void> {
  const c = makeChild(child);
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => insertChild(txn, c, nowIso()));
}

/** Removes a child and everything in their binder, row by row. Callers must confirm with the user first. */
export async function deleteChild(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const count = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM children');
    if ((count?.n ?? 0) <= 1) throw new RangeError('Keep at least one child in the binder');
    await txn.runAsync('DELETE FROM actions WHERE meeting_id IN (SELECT id FROM meetings WHERE child_id = ?)', [id]);
    await txn.runAsync('DELETE FROM meetings WHERE child_id = ?', [id]);
    await txn.runAsync('DELETE FROM incidents WHERE child_id = ?', [id]);
    await txn.runAsync('DELETE FROM claims WHERE child_id = ?', [id]);
    await txn.runAsync('DELETE FROM children WHERE id = ?', [id]);
  });
}

/** Creates a meeting, or updates the details of a stored one. Action items are never replaced by an edit. */
export async function saveMeeting(next: Meeting): Promise<void> {
  const m = makeMeeting(next);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await assertChild(txn, m.childId);
    const stored = await txn.getFirstAsync<{ id: string }>('SELECT id FROM meetings WHERE id = ?', [m.id]);
    if (!stored) {
      await insertMeeting(txn, m);
      return;
    }
    await txn.runAsync('UPDATE meetings SET date=?, type=?, attendees=?, notes=? WHERE id=?', [m.date, m.type, JSON.stringify(m.attendees), m.notes, m.id]);
  });
}

/** Deletes a meeting and its action items. Callers must confirm with the user first. */
export async function deleteMeeting(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM actions WHERE meeting_id = ?', [id]);
    await txn.runAsync('DELETE FROM meetings WHERE id = ?', [id]);
  });
}

/** Adds an open action item at the end of its meeting. */
export async function addAction(item: ActionItem): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const meeting = await txn.getFirstAsync<{ id: string }>('SELECT id FROM meetings WHERE id = ?', [item.meetingId]);
    if (!meeting) throw new RangeError('That meeting is no longer in your binder');
    const count = await txn.getFirstAsync<{ n: number; p: number | null }>('SELECT COUNT(*) AS n, MAX(position) AS p FROM actions WHERE meeting_id = ?', [item.meetingId]);
    const checked = makeActionItem(item);
    if (checked.status !== 'open') throw new RangeError('A new action item starts open');
    if ((count?.n ?? 0) >= 100) throw new RangeError('A meeting has too many action items');
    await insertAction(txn, checked, (count?.p ?? -1) + 1);
  });
}

/** Reads the stored action, applies one pure change to it and writes the result, so the stored status is what is checked. */
export async function changeAction(id: string, change: (stored: ActionItem) => ActionItem): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<ActionRow>('SELECT id, meeting_id, text, owner_role, due_on, status, resolved_on, drop_reason FROM actions WHERE id = ?', [id]);
    if (!row) throw new RangeError('That action item is no longer in your binder');
    const next = change(toAction(row));
    if (next.id !== id || next.meetingId !== row.meeting_id) throw new RangeError('An action item cannot move to another meeting');
    await updateAction(txn, next);
  });
}

export async function deleteAction(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM actions WHERE id = ?', [id]);
}

export async function createIncident(next: Incident): Promise<void> {
  const i = makeIncident(next);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await assertChild(txn, i.childId);
    await insertIncident(txn, i);
  });
}

export async function changeIncident(id: string, change: (stored: Incident) => Incident): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<IncidentRow>('SELECT * FROM incidents WHERE id = ?', [id]);
    if (!row) throw new RangeError('That incident is no longer in your binder');
    const next = change(toIncident(row));
    if (next.id !== id || next.childId !== row.child_id) throw new RangeError('An incident cannot move to another child');
    await updateIncident(txn, next);
  });
}

/** Edits an incident's details. The stored status decides what the edit may do. */
export function editIncident(edit: Incident, today: string): Promise<void> {
  return changeIncident(edit.id, (stored) => applyIncidentEdit(stored, edit, today));
}

export async function deleteIncident(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM incidents WHERE id = ?', [id]);
}

export async function createClaim(next: Claim): Promise<void> {
  const c = makeClaim(next);
  if (c.status !== 'unsubmitted') throw new RangeError('A new claim starts as not submitted');
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await assertChild(txn, c.childId);
    await insertClaim(txn, c);
  });
}

export async function changeClaim(id: string, change: (stored: Claim) => Claim): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<ClaimRow>('SELECT * FROM claims WHERE id = ?', [id]);
    if (!row) throw new RangeError('That claim is no longer in your binder');
    const next = change(toClaim(row));
    if (next.id !== id || next.childId !== row.child_id) throw new RangeError('A claim cannot move to another child');
    await updateClaim(txn, next);
  });
}

/** Edits the details of a claim. Status and recorded amounts stay as stored; the charge locks once money is recorded. */
export function editClaim(edit: Claim): Promise<void> {
  return changeClaim(edit.id, (stored) => {
    if (stored.status === 'closed') throw new RangeError('A closed claim cannot be edited');
    if (!canEditCharge(stored) && edit.chargedMinor !== stored.chargedMinor) throw new RangeError('The charge is locked once a reimbursement is recorded');
    return makeClaim({
      ...stored, serviceOn: edit.serviceOn, provider: edit.provider, service: edit.service, chargedMinor: edit.chargedMinor, paidOn: edit.paidOn,
      followUpOn: edit.followUpOn,
    });
  });
}

export async function deleteClaim(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM claims WHERE id = ?', [id]);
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
  for (const table of TABLES) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  const now = nowIso();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings));
    for (const c of backup.children) await insertChild(txn, c, now);
    for (const m of backup.meetings) await insertMeeting(txn, m);
    for (const i of backup.incidents) await insertIncident(txn, i);
    for (const c of backup.claims) await insertClaim(txn, c);
  });
}

/** Removes every record, including settings. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'children', 'meetings', 'actions', 'incidents', 'claims']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'iepbinder-raw-rows', exportedAt: nowIso(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS actions; DROP TABLE IF EXISTS meetings; DROP TABLE IF EXISTS incidents; DROP TABLE IF EXISTS claims;
    DROP TABLE IF EXISTS children; DROP TABLE IF EXISTS preferences; DROP TABLE IF EXISTS settings;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
