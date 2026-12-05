import {
  DEFAULT_SETTINGS, MAX_LABELS, amendSession, assertDiscardable, finishSession as finishDomain, logSession as logDomain, makeLabel, makeSettings,
  newId, newSession, pauseSession as pauseDomain, setSegmentMinutes, setTiePicks, startSegment, takeSessionNumber,
  type Claim, type Counters, type ServiceLabel, type Session, type Settings,
} from '../domain/index.ts';
import { getDB, type Txn } from './db';
import {
  SEGMENT_COLUMNS, SESSION_COLUMNS, insertSegments, insertSession, readSessionIn, toClaim, toCounters, toLabel, toSession, toSettings, writeSettings,
  type ClaimRow, type LabelRow, type SegmentRow, type SessionRow, type SettingsRow,
} from './rows';

export * from './claimsRepository';
export * from './maintenance';

export interface Home {
  readonly settings: Settings;
  readonly counters: Counters;
  readonly labels: readonly ServiceLabel[];
  /** The one running or paused session, if any. */
  readonly active: Session | null;
  /** Today's other sessions, newest first. */
  readonly today: readonly Session[];
  readonly claims: readonly Claim[];
  /** Client codes used before, most recent first. */
  readonly recentCodes: readonly string[];
}

const nowIso = (): string => new Date().toISOString();

async function sessionsWhere(where: string, params: (string | number)[], limit: number): Promise<Session[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<SessionRow>(`SELECT ${SESSION_COLUMNS} FROM sessions ${where} ORDER BY number DESC LIMIT ?`, [...params, limit]);
  if (rows.length === 0) return [];
  const marks = rows.map(() => '?').join(',');
  const segs = await db.getAllAsync<SegmentRow>(`SELECT ${SEGMENT_COLUMNS} FROM segments WHERE session_id IN (${marks}) ORDER BY session_id, position`, rows.map((r) => r.id));
  const bySession = new Map<string, SegmentRow[]>();
  for (const s of segs) bySession.set(s.session_id, [...(bySession.get(s.session_id) ?? []), s]);
  return rows.map((r) => toSession(r, bySession.get(r.id) ?? []));
}

export async function loadHome(today: string): Promise<Home> {
  const db = await getDB();
  const [settingsRow, labels, active, todays, claims, codes] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1'),
    db.getAllAsync<LabelRow>('SELECT id, code, timed FROM labels ORDER BY position'),
    sessionsWhere("WHERE status IN ('running','paused')", [], 1),
    sessionsWhere("WHERE date = ? AND status NOT IN ('running','paused')", [today], 100),
    db.getAllAsync<ClaimRow>('SELECT * FROM claims'),
    db.getAllAsync<{ client_code: string }>('SELECT client_code FROM sessions GROUP BY client_code ORDER BY MAX(number) DESC LIMIT 12'),
  ]);
  return {
    settings: toSettings(settingsRow), counters: toCounters(settingsRow), labels: labels.map(toLabel), active: active[0] ?? null,
    today: todays, claims: claims.map(toClaim), recentCodes: codes.map((c) => c.client_code),
  };
}

/** The newest sessions first. Pass a larger limit to see older ones. */
export function loadSessions(limit: number): Promise<Session[]> {
  return sessionsWhere('', [], limit);
}

export function loadSessionsOn(date: string): Promise<Session[]> {
  return sessionsWhere('WHERE date = ?', [date], 500);
}

export async function getSession(id: string): Promise<Session | null> {
  const db = await getDB();
  return readSessionIn(db, id);
}

async function readState(txn: Txn): Promise<{ settings: Settings; counters: Counters }> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  return { settings: toSettings(row), counters: toCounters(row) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  const next = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readState(txn);
    const held = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM claims');
    if ((held?.n ?? 0) > 0 && next.currency !== current.settings.currency) {
      throw new RangeError('The currency cannot change once you have claims. Totals are never mixed across currencies.');
    }
    await writeSettings(txn, next, current.counters);
  });
}

/** First run: the labels and the currency are saved together, then setup is marked done. */
export async function finishSetup(labels: readonly ServiceLabel[], currency: string): Promise<void> {
  const clean = labels.map(makeLabel);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readState(txn);
    let position = await nextLabelPosition(txn);
    for (const l of clean) {
      await assertLabelRoom(txn, l);
      await txn.runAsync('INSERT INTO labels (id, code, timed, position) VALUES (?, ?, ?, ?)', [l.id, l.code, l.timed ? 1 : 0, position]);
      position += 1;
    }
    await writeSettings(txn, makeSettings({ currency, setupDone: true }), current.counters);
  });
}

async function nextLabelPosition(txn: Txn): Promise<number> {
  const max = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM labels');
  return (max?.p ?? -1) + 1;
}

async function assertLabelRoom(txn: Txn, label: ServiceLabel): Promise<void> {
  const count = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM labels WHERE id != ?', [label.id]);
  if ((count?.n ?? 0) >= MAX_LABELS) throw new RangeError(`You can keep up to ${MAX_LABELS} service labels`);
  const same = await txn.getFirstAsync<{ id: string }>('SELECT id FROM labels WHERE code = ? COLLATE NOCASE AND id != ?', [label.code, label.id]);
  if (same) throw new RangeError('You already have a service with that code');
}

export async function saveLabel(label: ServiceLabel): Promise<void> {
  const l = makeLabel(label);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await assertLabelRoom(txn, l);
    const position = await nextLabelPosition(txn);
    await txn.runAsync(
      `INSERT INTO labels (id, code, timed, position) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET code=excluded.code, timed=excluded.timed`,
      [l.id, l.code, l.timed ? 1 : 0, position],
    );
  });
}

/** Past sessions keep the code text they were timed with. Callers must confirm with the user first. */
export async function deleteLabel(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM labels WHERE id = ?', [id]);
}

async function writeSessionBody(txn: Txn, s: Session): Promise<void> {
  await txn.runAsync('UPDATE sessions SET status = ?, tie_picks = ? WHERE id = ?', [s.status, JSON.stringify(s.tiePicks), s.id]);
  await txn.runAsync('DELETE FROM segments WHERE session_id = ?', [s.id]);
  await insertSegments(txn, s);
}

/** Reads the stored session inside the transaction and applies a pure domain move to it, so the stored state decides what is allowed. */
async function mutate(id: string, move: (stored: Session) => Session): Promise<Session> {
  const db = await getDB();
  const out: { value: Session | null } = { value: null };
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readSessionIn(txn, id);
    if (!stored) throw new RangeError('That session is no longer in your records');
    const next = move(stored);
    await writeSessionBody(txn, next);
    out.value = next;
  });
  if (!out.value) throw new RangeError('That session is no longer in your records');
  return out.value;
}

export interface BeginRequest {
  readonly clientCode: string;
  readonly label: Pick<ServiceLabel, 'code' | 'timed'>;
  readonly today: string;
}

/**
 * Taps a service. Uses the session already in progress, or takes the next session number and starts one for the client code.
 * Only one session can be in progress at a time.
 */
export async function beginSegment(request: BeginRequest): Promise<Session> {
  const db = await getDB();
  const out: { value: Session | null } = { value: null };
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<{ id: string }>("SELECT id FROM sessions WHERE status IN ('running','paused') LIMIT 1");
    const now = nowIso();
    if (row) {
      const stored = await readSessionIn(txn, row.id);
      if (!stored) throw new RangeError('That session is no longer in your records');
      const next = startSegment(stored, request.label, { now, id: newId('sg') });
      await writeSessionBody(txn, next);
      out.value = next;
      return;
    }
    const { settings, counters } = await readState(txn);
    const taken = takeSessionNumber(counters);
    const fresh = newSession({ id: newId('s'), number: taken.number, clientCode: request.clientCode, date: request.today, now });
    const next = startSegment(fresh, request.label, { now, id: newId('sg') });
    await insertSession(txn, next);
    await writeSettings(txn, settings, taken.counters);
    out.value = next;
  });
  if (!out.value) throw new RangeError('The session could not be started');
  return out.value;
}

export const pauseSession = (id: string): Promise<Session> => mutate(id, (s) => pauseDomain(s, nowIso()));
export const finishSession = (id: string): Promise<Session> => mutate(id, (s) => finishDomain(s, nowIso()));
export const logSession = (id: string): Promise<Session> => mutate(id, logDomain);
export const editSegmentMinutes = (id: string, segmentId: string, minutes: number): Promise<Session> => mutate(id, (s) => setSegmentMinutes(s, segmentId, minutes));
export const chooseTie = (id: string, picks: readonly string[]): Promise<Session> => mutate(id, (s) => setTiePicks(s, picks));

/** Makes a finished copy of a logged session with a reason. The original stays logged. Returns the copy's id. */
export async function amendLogged(id: string, reason: string): Promise<string> {
  const db = await getDB();
  let copyId = '';
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readSessionIn(txn, id);
    if (!stored) throw new RangeError('That session is no longer in your records');
    const existing = await txn.getFirstAsync<{ id: string }>('SELECT id FROM sessions WHERE amended_from_id = ? LIMIT 1', [id]);
    if (existing) throw new RangeError('This session has already been amended');
    const { settings, counters } = await readState(txn);
    const taken = takeSessionNumber(counters);
    copyId = newId('s');
    const copy = amendSession(stored, { id: copyId, number: taken.number, reason, now: nowIso(), newSegmentId: () => newId('sg') });
    await insertSession(txn, copy);
    await writeSettings(txn, settings, taken.counters);
  });
  return copyId;
}

/** Removes a session that is not logged. Its number is not reused. Callers must confirm with the user first. */
export async function discardSession(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await readSessionIn(txn, id);
    if (!stored) return;
    assertDiscardable(stored);
    await txn.runAsync('DELETE FROM segments WHERE session_id = ?', [id]);
    await txn.runAsync('DELETE FROM sessions WHERE id = ?', [id]);
  });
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

export { DEFAULT_SETTINGS };
