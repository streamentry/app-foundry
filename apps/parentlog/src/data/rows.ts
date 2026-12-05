import { DEFAULT_COUNTERS, DEFAULT_SETTINGS, makeSettings, readEntry, type Counters, type Entry, type Revision, type Settings } from '../domain/index.ts';
import type { Txn } from './db';

export interface SettingsRow {
  readonly other_parent_label: string;
  readonly children: string;
  readonly grace_minutes: number;
  readonly other_share_bps: number | null;
  readonly currency: string;
  readonly setup_done: number;
  readonly next_seq: number;
}

export interface EntryRow {
  readonly id: string;
  readonly seq: number;
  readonly kind: string;
  readonly created_at: string;
  readonly occurred_at: string;
  readonly utc_offset_min: number;
  readonly body: string;
  readonly withdrawn_at: string | null;
  readonly withdrawn_reason: string | null;
}

export interface RevisionRow {
  readonly entry_id: string;
  readonly n: number;
  readonly at: string;
  readonly changes: string;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new RangeError('A stored entry could not be read');
  }
}

export function toSettings(row: SettingsRow | null): Settings {
  if (!row) return DEFAULT_SETTINGS;
  const children = parseJson(row.children);
  return makeSettings({
    setupDone: row.setup_done === 1, otherParentLabel: row.other_parent_label,
    children: Array.isArray(children) ? (children as string[]) : [], graceMinutes: row.grace_minutes,
    otherShareBps: row.other_share_bps, currency: row.currency,
  });
}

export function toCounters(row: SettingsRow | null): Counters {
  return row ? { nextSeq: row.next_seq } : DEFAULT_COUNTERS;
}

export function toRevision(row: RevisionRow): Revision {
  return { n: row.n, at: row.at, changes: parseJson(row.changes) as Revision['changes'] };
}

/** Rebuilds an entry from its row and revision rows, then validates every invariant again. */
export function toEntry(row: EntryRow, revisions: readonly RevisionRow[]): Entry {
  const body = parseJson(row.body);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new RangeError('A stored entry could not be read');
  return readEntry({
    ...body, id: row.id, seq: row.seq, kind: row.kind, createdAt: row.created_at, occurredAt: row.occurred_at, utcOffsetMin: row.utc_offset_min,
    revisions: revisions.map(toRevision),
    withdrawn: row.withdrawn_at === null ? null : { at: row.withdrawn_at, reason: row.withdrawn_reason ?? '' },
  });
}

/** The kind-specific fields that live in the body column; everything else has its own column or table. */
const COLUMN_KEYS = ['id', 'seq', 'kind', 'createdAt', 'occurredAt', 'utcOffsetMin', 'revisions', 'withdrawn'] as const;

export function entryBody(entry: Entry): string {
  const rest: Record<string, unknown> = { ...entry };
  for (const key of COLUMN_KEYS) delete rest[key];
  return JSON.stringify(rest);
}

export async function writeSettings(txn: Txn, s: Settings, counters: Counters): Promise<void> {
  await txn.runAsync(
    `INSERT INTO settings (id, other_parent_label, children, grace_minutes, other_share_bps, currency, setup_done, next_seq)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET other_parent_label=excluded.other_parent_label, children=excluded.children,
       grace_minutes=excluded.grace_minutes, other_share_bps=excluded.other_share_bps, currency=excluded.currency,
       setup_done=excluded.setup_done, next_seq=excluded.next_seq`,
    [s.otherParentLabel, JSON.stringify(s.children), s.graceMinutes, s.otherShareBps, s.currency, s.setupDone ? 1 : 0, counters.nextSeq],
  );
}

export async function insertEntry(txn: Txn, e: Entry): Promise<void> {
  await txn.runAsync(
    `INSERT INTO entries (id, seq, kind, created_at, occurred_at, utc_offset_min, body, withdrawn_at, withdrawn_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [e.id, e.seq, e.kind, e.createdAt, e.occurredAt, e.utcOffsetMin, entryBody(e), e.withdrawn?.at ?? null, e.withdrawn?.reason ?? null],
  );
  for (const r of e.revisions) await insertRevision(txn, e.id, r);
}

export async function insertRevision(txn: Txn, entryId: string, r: Revision): Promise<void> {
  await txn.runAsync('INSERT INTO revisions (entry_id, n, at, changes) VALUES (?, ?, ?, ?)', [entryId, r.n, r.at, JSON.stringify(r.changes)]);
}
