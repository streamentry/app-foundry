import {
  makeQuote, makeRoom, makeTombstone,
  type AcceptMethod, type Opening, type Quote, type Room, type Status, type Tombstone, type UnitSystem, type VoidRecord,
} from '../domain/index.ts';
import type { OpeningRow, QuoteRow, RoomRow, TombRow } from './schema';

export type Param = string | number | null;

const flag = (n: number): boolean => n === 1;

export const toOpening = (r: OpeningRow): Opening => ({ id: r.id, label: r.label, count: r.count, areaHundredths: r.area_h });

export const toRoom = (r: RoomRow, openings: readonly Opening[]): Room => makeRoom({
  id: r.id, name: r.name, lengthH: r.length_h, widthH: r.width_h, heightH: r.height_h,
  surfaces: {
    walls: { on: flag(r.walls_on), coats: r.walls_coats }, ceiling: { on: flag(r.ceiling_on), coats: r.ceiling_coats },
    trim: { on: flag(r.trim_on), coats: r.trim_coats }, doors: { on: flag(r.doors_on), coats: r.doors_coats },
    windows: { on: flag(r.windows_on), coats: r.windows_coats },
  },
  trimLengthH: r.trim_length_h, doorCount: r.door_count, windowCount: r.window_count, openings, laborMinutes: r.labor_minutes,
});

export const toTombstone = (r: TombRow): Tombstone => makeTombstone({ number: r.number, deletedOn: r.deleted_on });

export function toQuote(r: QuoteRow, rooms: readonly Room[]): Quote {
  return makeQuote({
    id: r.id, number: r.number, prefix: r.prefix, customerName: r.customer_name, phone: r.phone, address: r.address, currency: r.currency,
    unit: r.unit as UnitSystem, discountMinor: r.discount_minor, taxBps: r.tax_bps, laborMode: flag(r.labor_mode), hourlyRateMinor: r.hourly_minor,
    rates: { wallsMinor: r.rate_walls, ceilingMinor: r.rate_ceiling, trimMinor: r.rate_trim, doorMinor: r.rate_door, windowMinor: r.rate_window },
    paint: { coverageHundredths: r.paint_coverage, containerPriceMinor: r.paint_price, markupBps: r.paint_markup_bps },
    rooms, status: r.status as Status, createdOn: r.created_on, sentOn: r.sent_on,
    acceptance: r.accepted_name !== null && r.accepted_on !== null && r.accepted_method !== null
      ? { name: r.accepted_name, acceptedOn: r.accepted_on, method: r.accepted_method as AcceptMethod, note: r.accepted_note ?? '' } : null,
    decline: r.declined_on !== null ? { declinedOn: r.declined_on, note: r.declined_note ?? '' } : null,
    voided: r.voided_on !== null && r.void_reason !== null && r.void_from !== null
      ? { voidedOn: r.voided_on, reason: r.void_reason, from: r.void_from as VoidRecord['from'] } : null,
  });
}

export const QUOTE_INSERT = `INSERT INTO quotes (id, number, prefix, customer_name, phone, address, currency, unit, discount_minor, tax_bps,
  labor_mode, hourly_minor, rate_walls, rate_ceiling, rate_trim, rate_door, rate_window, paint_coverage, paint_price, paint_markup_bps,
  status, created_on, sent_on, accepted_name, accepted_on, accepted_method, accepted_note, declined_on, declined_note, voided_on,
  void_reason, void_from, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const quoteParams = (q: Quote, now: string): Param[] => [
  q.id, q.number, q.prefix, q.customerName, q.phone, q.address, q.currency, q.unit, q.discountMinor, q.taxBps, q.laborMode ? 1 : 0,
  q.hourlyRateMinor, q.rates.wallsMinor, q.rates.ceilingMinor, q.rates.trimMinor, q.rates.doorMinor, q.rates.windowMinor,
  q.paint.coverageHundredths, q.paint.containerPriceMinor, q.paint.markupBps, q.status, q.createdOn, q.sentOn,
  q.acceptance?.name ?? null, q.acceptance?.acceptedOn ?? null, q.acceptance?.method ?? null, q.acceptance?.note ?? null,
  q.decline?.declinedOn ?? null, q.decline?.note ?? null, q.voided?.voidedOn ?? null, q.voided?.reason ?? null, q.voided?.from ?? null, now,
];

/** The mutable columns only: number, prefix, id and created_on are never written after insert. */
export const QUOTE_UPDATE = `UPDATE quotes SET customer_name=?, phone=?, address=?, currency=?, unit=?, discount_minor=?, tax_bps=?,
  labor_mode=?, hourly_minor=?, rate_walls=?, rate_ceiling=?, rate_trim=?, rate_door=?, rate_window=?, paint_coverage=?, paint_price=?,
  paint_markup_bps=?, status=?, sent_on=?, accepted_name=?, accepted_on=?, accepted_method=?, accepted_note=?, declined_on=?,
  declined_note=?, voided_on=?, void_reason=?, void_from=?, updated_at=? WHERE id=?`;

export function quoteUpdateParams(q: Quote, now: string): Param[] {
  const p = quoteParams(q, now);
  // Drop id, number, prefix (0-2) and created_on (21); the id goes last for the WHERE clause.
  return [...p.slice(3, 21), ...p.slice(22), q.id];
}

export const ROOM_INSERT = `INSERT INTO rooms (id, quote_id, position, name, length_h, width_h, height_h, walls_on, walls_coats, ceiling_on,
  ceiling_coats, trim_on, trim_coats, doors_on, doors_coats, windows_on, windows_coats, trim_length_h, door_count, window_count,
  labor_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const roomParams = (quoteId: string, r: Room, position: number): Param[] => {
  const s = r.surfaces;
  return [
    r.id, quoteId, position, r.name, r.lengthH, r.widthH, r.heightH, s.walls.on ? 1 : 0, s.walls.coats, s.ceiling.on ? 1 : 0, s.ceiling.coats,
    s.trim.on ? 1 : 0, s.trim.coats, s.doors.on ? 1 : 0, s.doors.coats, s.windows.on ? 1 : 0, s.windows.coats, r.trimLengthH,
    r.doorCount, r.windowCount, r.laborMinutes,
  ];
};

export const OPENING_INSERT = 'INSERT INTO openings (id, room_id, position, label, count, area_h) VALUES (?, ?, ?, ?, ?, ?)';
export const openingParams = (roomId: string, o: Opening, position: number): Param[] => [o.id, roomId, position, o.label, o.count, o.areaHundredths];
