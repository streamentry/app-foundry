import type { Acceptance, AcceptanceMethod, Bid, Category, Line, Room, RoomKind, Status, Tombstone, Voided } from '../domain/index.ts';
import type { BidRow, LineRow, RoomRow, TombRow } from './schema';

export const BID_COLS = `id, number, title, client, address, currency, markup_bps, contingency_bps, tax_bps, notes, status, created_on,
  presented_on, accepted_name, accepted_on, accepted_method, accepted_note, declined_on, declined_note, voided_on, void_reason, void_from`;
export const ROOM_COLS = 'id, bid_id, position, kind, name';
export const LINE_COLS = 'id, room_id, position, description, category, qty_hundredths, unit, unit_cost_minor, allowance_minor, sel_item, sel_actual_minor, sel_on';

export const BID_INSERT = `INSERT INTO bids (${BID_COLS}, updated_at) VALUES (${Array.from({ length: 22 }, () => '?').join(', ')}, ?)`;
export const BID_UPDATE = `UPDATE bids SET title=?, client=?, address=?, currency=?, markup_bps=?, contingency_bps=?, tax_bps=?, notes=?, status=?,
  presented_on=?, accepted_name=?, accepted_on=?, accepted_method=?, accepted_note=?, declined_on=?, declined_note=?, voided_on=?, void_reason=?,
  void_from=?, updated_at=? WHERE id=?`;
export const ROOM_INSERT = 'INSERT INTO rooms (id, bid_id, position, kind, name) VALUES (?, ?, ?, ?, ?)';
export const LINE_INSERT = `INSERT INTO lines (${LINE_COLS}) VALUES (${Array.from({ length: 12 }, () => '?').join(', ')})`;

type Param = string | number | null;

export function bidInsertParams(b: Bid, now: string): Param[] {
  return [
    b.id, b.number, b.title, b.client, b.address, b.currency, b.markupBps, b.contingencyBps, b.taxBps, b.notes, b.status, b.createdOn,
    b.presentedOn, b.acceptance?.name ?? null, b.acceptance?.acceptedOn ?? null, b.acceptance?.method ?? null, b.acceptance?.note ?? null,
    b.declined?.declinedOn ?? null, b.declined?.note ?? null, b.voided?.voidedOn ?? null, b.voided?.reason ?? null, b.voided?.from ?? null, now,
  ];
}

export function bidUpdateParams(b: Bid, now: string): Param[] {
  return [
    b.title, b.client, b.address, b.currency, b.markupBps, b.contingencyBps, b.taxBps, b.notes, b.status, b.presentedOn,
    b.acceptance?.name ?? null, b.acceptance?.acceptedOn ?? null, b.acceptance?.method ?? null, b.acceptance?.note ?? null,
    b.declined?.declinedOn ?? null, b.declined?.note ?? null, b.voided?.voidedOn ?? null, b.voided?.reason ?? null, b.voided?.from ?? null,
    now, b.id,
  ];
}

export const roomParams = (bidId: string, r: Room, position: number): Param[] => [r.id, bidId, position, r.kind, r.name];

export const lineParams = (roomId: string, l: Line, position: number): Param[] => [
  l.id, roomId, position, l.description, l.category, l.qtyHundredths, l.unit, l.unitCostMinor, l.allowanceMinor,
  l.selection?.item ?? null, l.selection?.actualMinor ?? null, l.selection?.selectedOn ?? null,
];

export function toLine(r: LineRow): Line {
  const selection = r.sel_item !== null && r.sel_actual_minor !== null && r.sel_on !== null
    ? { item: r.sel_item, actualMinor: r.sel_actual_minor, selectedOn: r.sel_on } : null;
  return {
    id: r.id, description: r.description, category: r.category as Category, qtyHundredths: r.qty_hundredths, unit: r.unit,
    unitCostMinor: r.unit_cost_minor, allowanceMinor: r.allowance_minor, selection,
  };
}

export const toRoom = (r: RoomRow, lines: readonly Line[]): Room => ({ id: r.id, kind: r.kind as RoomKind, name: r.name, lines });

export function toBid(r: BidRow, rooms: readonly Room[]): Bid {
  const acceptance: Acceptance | null = r.accepted_name !== null && r.accepted_on !== null && r.accepted_method !== null
    ? { name: r.accepted_name, acceptedOn: r.accepted_on, method: r.accepted_method as AcceptanceMethod, note: r.accepted_note ?? '' } : null;
  const voided: Voided | null = r.voided_on !== null && r.void_reason !== null && r.void_from !== null
    ? { voidedOn: r.voided_on, reason: r.void_reason, from: r.void_from as Voided['from'] } : null;
  return {
    id: r.id, number: r.number, title: r.title, client: r.client, address: r.address, currency: r.currency, markupBps: r.markup_bps,
    contingencyBps: r.contingency_bps, taxBps: r.tax_bps, notes: r.notes, rooms, status: r.status as Status, createdOn: r.created_on,
    presentedOn: r.presented_on, acceptance, declined: r.declined_on !== null ? { declinedOn: r.declined_on, note: r.declined_note ?? '' } : null, voided,
  };
}

export const toTombstone = (r: TombRow): Tombstone => ({ number: r.number, deletedOn: r.deleted_on });
