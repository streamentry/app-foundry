import {
  DEFAULT_COUNTERS, DEFAULT_SETTINGS, makeClaim, makeLabel, makeSession,
  type Claim, type Counters, type ServiceLabel, type Session, type Settings,
} from '../domain/index.ts';
import type { Txn } from './db';

/** Anything that can read rows: the database or a transaction. */
export type Reader = Pick<Txn, 'getFirstAsync' | 'getAllAsync'>;

export interface SettingsRow { currency: string; setup_done: number; next_session: number }
export interface LabelRow { id: string; code: string; timed: number }
export interface SessionRow {
  id: string; number: number; client_code: string; date: string; status: string; tie_picks: string;
  amended_from_id: string | null; amend_reason: string; created_at: string;
}
export interface SegmentRow {
  id: string; session_id: string; code: string; timed: number; started_at: string; stopped_at: string | null; minutes: number; overrun: number;
}
export interface ClaimRow {
  id: string; date_of_service: string; client_code: string; payer: string; amount_minor: number; submitted_on: string; status: string;
  denial_reason: string; appeal_by: string | null; write_off_reason: string;
}

export const SESSION_COLUMNS = 'id, number, client_code, date, status, tie_picks, amended_from_id, amend_reason, created_at';
export const SEGMENT_COLUMNS = 'id, session_id, code, timed, started_at, stopped_at, minutes, overrun';

export const toSettings = (r: SettingsRow | null): Settings => (r ? { currency: r.currency, setupDone: r.setup_done === 1 } : DEFAULT_SETTINGS);
export const toCounters = (r: SettingsRow | null): Counters => (r ? { nextSession: r.next_session } : DEFAULT_COUNTERS);
export const toLabel = (r: LabelRow): ServiceLabel => makeLabel({ id: r.id, code: r.code, timed: r.timed === 1 });

function parsePicks(text: string): string[] {
  try {
    const v: unknown = JSON.parse(text);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toSession(r: SessionRow, segments: readonly SegmentRow[]): Session {
  return makeSession({
    id: r.id, number: r.number, clientCode: r.client_code, date: r.date, status: r.status as Session['status'],
    segments: segments.map((s) => ({
      id: s.id, code: s.code, timed: s.timed === 1, startedAt: s.started_at, stoppedAt: s.stopped_at, minutes: s.minutes, overrun: s.overrun === 1,
    })),
    tiePicks: parsePicks(r.tie_picks), amendedFromId: r.amended_from_id, amendReason: r.amend_reason, createdAt: r.created_at,
  });
}

export const toClaim = (r: ClaimRow): Claim => makeClaim({
  id: r.id, dateOfService: r.date_of_service, clientCode: r.client_code, payer: r.payer, amountMinor: r.amount_minor, submittedOn: r.submitted_on,
  status: r.status as Claim['status'], denialReason: r.denial_reason, appealBy: r.appeal_by, writeOffReason: r.write_off_reason,
});

export async function writeSettings(txn: Txn, s: Settings, c: Counters): Promise<void> {
  await txn.runAsync(
    `INSERT INTO settings (id, currency, setup_done, next_session) VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET currency=excluded.currency, setup_done=excluded.setup_done, next_session=excluded.next_session`,
    [s.currency, s.setupDone ? 1 : 0, c.nextSession],
  );
}

export async function insertSegments(txn: Txn, s: Session): Promise<void> {
  let position = 0;
  for (const x of s.segments) {
    await txn.runAsync(
      `INSERT INTO segments (id, session_id, position, code, timed, started_at, stopped_at, minutes, overrun) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [x.id, s.id, position, x.code, x.timed ? 1 : 0, x.startedAt, x.stoppedAt, x.minutes, x.overrun ? 1 : 0],
    );
    position += 1;
  }
}

export async function insertSession(txn: Txn, s: Session): Promise<void> {
  await txn.runAsync(
    `INSERT INTO sessions (${SESSION_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [s.id, s.number, s.clientCode, s.date, s.status, JSON.stringify(s.tiePicks), s.amendedFromId, s.amendReason, s.createdAt],
  );
  await insertSegments(txn, s);
}

export async function insertClaim(txn: Txn, c: Claim): Promise<void> {
  await txn.runAsync(
    `INSERT INTO claims (id, date_of_service, client_code, payer, amount_minor, submitted_on, status, denial_reason, appeal_by, write_off_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [c.id, c.dateOfService, c.clientCode, c.payer, c.amountMinor, c.submittedOn, c.status, c.denialReason, c.appealBy, c.writeOffReason],
  );
}

export async function readSessionIn(txn: Reader, id: string): Promise<Session | null> {
  const row = await txn.getFirstAsync<SessionRow>(`SELECT ${SESSION_COLUMNS} FROM sessions WHERE id = ?`, [id]);
  if (!row) return null;
  const segments = await txn.getAllAsync<SegmentRow>(`SELECT ${SEGMENT_COLUMNS} FROM segments WHERE session_id = ? ORDER BY position`, [id]);
  return toSession(row, segments);
}
