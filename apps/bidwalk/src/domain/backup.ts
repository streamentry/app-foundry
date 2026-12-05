import {
  DEFAULT_SETTINGS, type Acceptance, type AcceptanceMethod, type Bid, type Category, type Declined, type Line, type Room, type RoomKind,
  type Selection, type Settings, type Status, type Tombstone, type Voided,
} from './types.ts';
import { makeBid, makeSettings, makeTombstone } from './validate.ts';
import { assertNumberIntegrity } from './workflow.ts';

export const BACKUP_FORMAT = 'bidwalk-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BIDS = 500;
export const MAX_BACKUP_ROOMS = 5_000;
export const MAX_BACKUP_LINES = 40_000;
export const MAX_BACKUP_TOMBSTONES = 5_000;

/** The room as stored: lines are kept in a separate flat list and linked by roomId. */
export interface BackupRoom { readonly id: string; readonly bidId: string; readonly kind: RoomKind; readonly name: string }
export interface BackupLine extends Omit<Line, 'id'> { readonly id: string; readonly roomId: string }
export type BackupBid = Omit<Bid, 'rooms'>;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  /** The number the next bid will receive. Only ever increases. */
  readonly nextBidNumber: number;
  readonly bids: readonly BackupBid[];
  readonly rooms: readonly BackupRoom[];
  readonly lines: readonly BackupLine[];
  readonly tombstones: readonly Tombstone[];
}

export function makeBackup(settings: Settings, bids: readonly Bid[], tombstones: readonly Tombstone[], nextBidNumber: number, now: Date): Backup {
  const rooms: BackupRoom[] = [];
  const lines: BackupLine[] = [];
  const flat: BackupBid[] = bids.map(({ rooms: bidRooms, ...rest }) => {
    for (const r of bidRooms) {
      rooms.push({ id: r.id, bidId: rest.id, kind: r.kind, name: r.name });
      for (const l of r.lines) lines.push({ ...l, roomId: r.id });
    }
    return rest;
  });
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, nextBidNumber, bids: flat, rooms, lines, tombstones };
}

/** Rebuilds nested bids from the flat lists. Order within a bid or room follows list order. */
export function assembleBids(bids: readonly BackupBid[], rooms: readonly BackupRoom[], lines: readonly BackupLine[]): Bid[] {
  const linesByRoom = new Map<string, Line[]>();
  for (const { roomId, ...line } of lines) linesByRoom.set(roomId, [...(linesByRoom.get(roomId) ?? []), line]);
  const roomsByBid = new Map<string, Room[]>();
  for (const r of rooms) {
    roomsByBid.set(r.bidId, [...(roomsByBid.get(r.bidId) ?? []), { id: r.id, kind: r.kind, name: r.name, lines: linesByRoom.get(r.id) ?? [] }]);
  }
  return bids.map((b) => makeBid({ ...b, rooms: roomsByBid.get(b.id) ?? [] }));
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}
function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function readSelection(v: unknown): Selection | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Selection');
  return { item: str(r, 'item'), actualMinor: num(r, 'actualMinor'), selectedOn: str(r, 'selectedOn') };
}
function readAcceptance(v: unknown): Acceptance | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Acceptance record');
  return { name: str(r, 'name'), acceptedOn: str(r, 'acceptedOn'), method: str(r, 'method') as AcceptanceMethod, note: str(r, 'note') };
}
function readDeclined(v: unknown): Declined | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Decline record');
  return { declinedOn: str(r, 'declinedOn'), note: str(r, 'note') };
}
function readVoided(v: unknown): Voided | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Void record');
  return { voidedOn: str(r, 'voidedOn'), reason: str(r, 'reason'), from: str(r, 'from') as Voided['from'] };
}

function readLine(v: unknown): BackupLine {
  const r = asRecord(v, 'Line');
  return {
    id: str(r, 'id'), roomId: str(r, 'roomId'), description: str(r, 'description'), category: str(r, 'category') as Category,
    qtyHundredths: num(r, 'qtyHundredths'), unit: str(r, 'unit'), unitCostMinor: num(r, 'unitCostMinor'),
    allowanceMinor: nullableNum(r, 'allowanceMinor'), selection: readSelection(r.selection),
  };
}
function readRoom(v: unknown): BackupRoom {
  const r = asRecord(v, 'Room');
  return { id: str(r, 'id'), bidId: str(r, 'bidId'), kind: str(r, 'kind') as RoomKind, name: str(r, 'name') };
}
function readBid(v: unknown): BackupBid {
  const r = asRecord(v, 'Bid');
  return {
    id: str(r, 'id'), number: num(r, 'number'), title: str(r, 'title'), client: str(r, 'client'), address: str(r, 'address'),
    currency: str(r, 'currency'), markupBps: num(r, 'markupBps'), contingencyBps: num(r, 'contingencyBps'), taxBps: num(r, 'taxBps'),
    notes: str(r, 'notes'), status: str(r, 'status') as Status, createdOn: str(r, 'createdOn'), presentedOn: nullableStr(r, 'presentedOn'),
    acceptance: readAcceptance(r.acceptance), declined: readDeclined(r.declined), voided: readVoided(r.voided),
  };
}
function readSettings(v: unknown): Settings {
  if (v === undefined) return DEFAULT_SETTINGS;
  const r = asRecord(v, 'Settings');
  return makeSettings({
    businessName: str(r, 'businessName'), businessContact: str(r, 'businessContact'),
    defaultMarkupBps: num(r, 'defaultMarkupBps'), defaultContingencyBps: num(r, 'defaultContingencyBps'),
  });
}

/** Whole-collection checks that need every record: links between records and the never-reuse rule. */
function assertLinks(bids: readonly BackupBid[], rooms: readonly BackupRoom[], lines: readonly BackupLine[]): void {
  const bidIds = new Set(bids.map((b) => b.id));
  if (rooms.some((r) => !bidIds.has(r.bidId))) throw new RangeError('Backup has rooms for a missing bid');
  const roomIds = new Set(rooms.map((r) => r.id));
  if (lines.some((l) => !roomIds.has(l.roomId))) throw new RangeError('Backup has lines for a missing room');
}

export interface ParsedBackup extends Omit<Backup, 'bids' | 'rooms' | 'lines'> {
  /** Nested, fully validated bids. */
  readonly bids: readonly Bid[];
}

/** Validates the whole file, shapes, bounds, links and number rules, before anything is written. */
export function parseBackup(json: string): ParsedBackup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a BidWalk backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a BidWalk backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of BidWalk');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const [rb, rr, rl, rt] = [list(root, 'bids'), list(root, 'rooms'), list(root, 'lines'), list(root, 'tombstones')];
  if (rb.length > MAX_BACKUP_BIDS || rr.length > MAX_BACKUP_ROOMS || rl.length > MAX_BACKUP_LINES || rt.length > MAX_BACKUP_TOMBSTONES) {
    throw new RangeError('Backup is too large');
  }
  const settings = readSettings(root.settings);
  const flatBids = rb.map(readBid);
  const flatRooms = rr.map(readRoom);
  const flatLines = rl.map(readLine);
  assertUnique(flatBids.map((b) => b.id), 'bids');
  assertUnique(flatRooms.map((r) => r.id), 'rooms');
  assertUnique(flatLines.map((l) => l.id), 'lines');
  assertLinks(flatBids, flatRooms, flatLines);
  const bids = assembleBids(flatBids, flatRooms, flatLines);
  const tombstones = rt.map((v) => {
    const r = asRecord(v, 'Deleted-draft record');
    return makeTombstone({ number: num(r, 'number'), deletedOn: str(r, 'deletedOn') });
  });
  const nextBidNumber = num(root, 'nextBidNumber');
  assertNumberIntegrity(bids, tombstones, nextBidNumber);
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, settings, nextBidNumber, bids, tombstones };
}
