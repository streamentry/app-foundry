import { MAX_CUSTOMERS, MAX_MILLI, UNITS, isUnit } from './amount.ts';
import { isDate } from './dates.ts';
import { MAX_DAYS, MAX_ITEMS, MAX_KEEPS, MAX_NAME, MAX_PITCHES, outcomeError } from './truck.ts';
import type { Day, Item, Line, Outcome, Pitch, Truck, Unit } from './types.ts';

const APP = 'hatchpar';
const VERSION = 1;
/** Above the size of a completely full history, so a backup the app saves is one it can restore. */
export const MAX_BACKUP_BYTES = 120 * 1024 * 1024;
type Raw = Record<string, unknown>;

function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new RangeError(`This file is not a usable Hatchpar backup (${what}).`);
}
function record(v: unknown, what: string): Raw {
  need(typeof v === 'object' && v !== null && !Array.isArray(v), what);
  return v as Raw;
}
const text = (v: unknown, what: string): string => { need(typeof v === 'string' && v.trim() !== '' && v.length <= MAX_NAME, what); return v; };
const whole = (v: unknown, min: number, max: number, what: string): number => { need(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max, what); return v; };
const flag = (v: unknown, what: string): boolean => { need(typeof v === 'boolean', what); return v; };
const time = (v: unknown): number => { need(typeof v === 'number' && Number.isFinite(v) && v >= 0, 'time'); return v; };
const list = (v: unknown, max: number, what: string): unknown[] => { need(Array.isArray(v) && v.length <= max, what); return v; };
const unit = (v: unknown): Unit => { need(isUnit(v), 'unit'); return v; };
const amount = (v: unknown, u: Unit, what: string, min = 0): number => {
  const n = whole(v, min, MAX_MILLI, what);
  need(!UNITS[u].whole || n % 1000 === 0, what);
  return n;
};
function hours(r: Raw): { start: number; end: number } {
  const start = whole(r.start, 0, 1439, 'hours');
  const end = whole(r.end, 0, 1439, 'hours');
  need(start !== end, 'hours');
  return { start, end };
}
const unique = (ids: readonly string[]): void => need(new Set(ids).size === ids.length, 'repeated id');

export function parseItem(v: unknown): Item {
  const i = record(v, 'item');
  const u = unit(i.unit);
  return { id: text(i.id, 'id'), name: text(i.name, 'name'), unit: u, batch: amount(i.batch, u, 'batch', 1), guess: whole(i.guess, 1, MAX_MILLI, 'guess'), keeps: whole(i.keeps, 0, MAX_KEEPS, 'days kept'), createdAt: time(i.createdAt) };
}
export function parsePitch(v: unknown): Pitch {
  const p = record(v, 'pitch');
  return { id: text(p.id, 'id'), name: text(p.name, 'name'), ...hours(p), createdAt: time(p.createdAt) };
}
const dayOrNull = (v: unknown, what: string): string | null => { need(v === null || isDate(v), what); return v; };
function outcome(v: unknown, u: Unit): Outcome | null {
  if (v === null) return null;
  const o = record(v, 'result');
  return { left: amount(o.left, u, 'left over'), soldAt: o.soldAt === null ? null : whole(o.soldAt, 0, 1439, 'sold out time'), kept: flag(o.kept, 'kept'), from: dayOrNull(o.from, 'kept') };
}
function line(v: unknown): Line {
  const l = record(v, 'line');
  const u = unit(l.unit);
  return {
    itemId: text(l.itemId, 'id'), name: text(l.name, 'name'), unit: u, have: amount(l.have, u, 'on hand'), counted: flag(l.counted, 'on hand'), haveFrom: dayOrNull(l.haveFrom, 'on hand'),
    suggested: amount(l.suggested, u, 'suggestion'), make: amount(l.make, u, 'to make'), custom: flag(l.custom, 'to make'), done: flag(l.done, 'done'), out: outcome(l.out, u),
  };
}
export function parseDay(v: unknown): Day {
  const d = record(v, 'day');
  need(isDate(d.date), 'date');
  const closedAt = d.closedAt === null ? null : time(d.closedAt);
  const day: Day = {
    id: text(d.id, 'id'), date: d.date, pitchId: text(d.pitchId, 'id'), pitchName: text(d.pitchName, 'name'), ...hours(d), expected: whole(d.expected, 1, MAX_CUSTOMERS, 'customers'),
    actual: closedAt === null ? null : whole(d.actual, 1, MAX_CUSTOMERS, 'customers'), closedAt, lines: list(d.lines, MAX_ITEMS, 'lines').map(line),
  };
  unique(day.lines.map((l) => l.itemId));
  for (const l of day.lines) need(closedAt === null ? l.out === null : l.out !== null && outcomeError(day, l, l.out) === null, 'result');
  return day;
}

export const backupText = (truck: Truck, now: Date): string => JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), truck });

/** Checks the whole file before anything is replaced; throws RangeError with a readable reason. */
export function parseBackup(raw: string): Truck {
  let json: unknown;
  try { json = JSON.parse(raw); } catch { throw new RangeError('This file is not a Hatchpar backup.'); }
  const file = record(json, 'contents');
  need(file.app === APP, 'made by another app');
  need(file.version === VERSION, 'made by a different version');
  const t = record(file.truck, 'contents');
  const items = list(t.items, MAX_ITEMS, 'items').map(parseItem);
  const pitches = list(t.pitches, MAX_PITCHES, 'pitches').map(parsePitch);
  const days = list(t.days, MAX_DAYS, 'days').map(parseDay);
  for (const group of [items, pitches, days]) unique(group.map((r) => r.id));
  const open = days.filter((d) => d.closedAt === null);
  need(open.length <= 1, 'two open days');
  need(open.every((d) => pitches.some((p) => p.id === d.pitchId) && d.lines.every((l) => items.some((i) => i.id === l.itemId && i.unit === l.unit))), 'open day');
  return { items, pitches, days };
}
