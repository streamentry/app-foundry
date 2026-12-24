import { isDay } from './dates.ts';
import { CODE, LIMITS, MAX_COUNT, MAX_LOT_GRAMS, MAX_NAME, MAX_TARE } from './farm.ts';
import { lotKey, pickNet } from './lots.ts';
import {
  OUTLET_KINDS,
  type Bed,
  type Container,
  type Crop,
  type Dispatch,
  type Farm,
  type Outlet,
  type OutletKind,
  type Pick,
} from './types.ts';
import { MAX_CM, MAX_GRAMS, MIN_CM } from './weight.ts';

const APP = 'furrowlot';
const VERSION = 1;
/** Above the size of a completely full log, so a backup the app saves is one it can restore. */
export const MAX_BACKUP_BYTES = 40 * 1024 * 1024;
type Raw = Record<string, unknown>;

function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new RangeError(`This file is not a usable Furrowlot backup (${what}).`);
}
function record(v: unknown, what: string): Raw {
  need(typeof v === 'object' && v !== null && !Array.isArray(v), what);
  return v as Raw;
}
const text = (v: unknown, what: string): string => {
  need(typeof v === 'string' && v.trim() !== '' && v.length <= MAX_NAME, what);
  return v;
};
const id = (v: unknown, what: string): string => {
  need(typeof v === 'string' && v !== '' && v.length <= 80 && !v.includes('|'), what);
  return v;
};
const whole = (v: unknown, min: number, max: number, what: string): number => {
  need(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max, what);
  return v;
};
const flag = (v: unknown, what: string): boolean => {
  need(typeof v === 'boolean', what);
  return v;
};
/** The first moment of 2200: later than any day the log accepts. */
export const MAX_TIME = Date.UTC(2200, 0, 1);
const time = (v: unknown): number => {
  need(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_TIME, 'time');
  return v;
};
const day = (v: unknown): string => {
  need(isDay(v), 'day');
  return v;
};
const list = (v: unknown, max: number, what: string): unknown[] => {
  need(Array.isArray(v) && v.length <= max, what);
  return v;
};
const listed = (r: Raw, what: string) => ({
  id: id(r.id, `${what} id`),
  name: text(r.name, `${what} name`),
  retired: flag(r.retired, `${what} retired`),
  createdAt: time(r.createdAt),
});

export function parseBed(v: unknown): Bed {
  const r = record(v, 'bed');
  return { ...listed(r, 'bed'), lengthCm: whole(r.lengthCm, MIN_CM, MAX_CM, 'bed length') };
}
export function parseCrop(v: unknown): Crop {
  const r = record(v, 'crop');
  need(typeof r.code === 'string' && CODE.test(r.code), 'crop code');
  return { ...listed(r, 'crop'), code: r.code };
}
export function parseContainer(v: unknown): Container {
  const r = record(v, 'container');
  return { ...listed(r, 'container'), tareG: whole(r.tareG, 0, MAX_TARE, 'container weight') };
}
const kind = (v: unknown): OutletKind => {
  need(OUTLET_KINDS.includes(v as OutletKind), 'destination kind');
  return v as OutletKind;
};
export function parseOutlet(v: unknown): Outlet {
  const r = record(v, 'destination');
  return { ...listed(r, 'destination'), kind: kind(r.kind) };
}
export function parsePick(v: unknown): Pick {
  const r = record(v, 'crate');
  const pick: Pick = {
    id: id(r.id, 'crate id'),
    cropId: id(r.cropId, 'crate crop'),
    bedId: id(r.bedId, 'crate bed'),
    day: day(r.day),
    at: time(r.at),
    grossG: whole(r.grossG, 1, MAX_GRAMS, 'scale weight'),
    containerId: r.containerId === null ? null : id(r.containerId, 'crate container'),
    count: whole(r.count, 0, MAX_COUNT, 'container count'),
    tareG: whole(r.tareG, 0, MAX_TARE, 'container weight'),
    ...(r.bedCm === undefined ? {} : { bedCm: whole(r.bedCm, MIN_CM, MAX_CM, 'crate bed length') }),
  };
  need(pick.containerId !== null || pick.tareG === 0, 'container weight');
  need(pickNet(pick) > 0, 'net weight');
  return pick;
}
export function parseDispatch(v: unknown): Dispatch {
  const r = record(v, 'sent entry');
  return {
    id: id(r.id, 'sent id'),
    cropId: id(r.cropId, 'sent crop'),
    day: day(r.day),
    outletId: id(r.outletId, 'sent destination'),
    grams: whole(r.grams, 1, MAX_LOT_GRAMS, 'sent weight'),
    at: time(r.at),
    ...(r.kind === undefined ? {} : { kind: kind(r.kind) }),
  };
}

const ids = (items: readonly { readonly id: string }[], what: string): Set<string> => {
  const set = new Set(items.map((i) => i.id));
  need(set.size === items.length, `repeated ${what}`);
  return set;
};

/** Checks a whole farm: every part well formed, every reference resolved, no lot sent beyond its weight. */
export function checkFarm(farm: Farm): Farm {
  const beds = ids(farm.beds, 'bed');
  const crops = ids(farm.crops, 'crop');
  const containers = ids(farm.containers, 'container');
  const outlets = ids(farm.outlets, 'destination');
  ids(farm.picks, 'crate');
  ids(farm.dispatches, 'sent entry');
  need(new Set(farm.crops.map((c) => c.code)).size === farm.crops.length, 'repeated crop code');
  const net = new Map<string, number>();
  for (const p of farm.picks) {
    need(beds.has(p.bedId), 'crate without its bed');
    need(crops.has(p.cropId), 'crate without its crop');
    need(p.containerId === null || containers.has(p.containerId), 'crate without its container');
    const key = lotKey(p.cropId, p.day);
    net.set(key, (net.get(key) ?? 0) + pickNet(p));
  }
  const sent = new Map<string, number>();
  for (const d of farm.dispatches) {
    need(outlets.has(d.outletId), 'sent entry without its destination');
    const key = lotKey(d.cropId, d.day);
    need(net.has(key), 'sent entry without its lot');
    sent.set(key, (sent.get(key) ?? 0) + d.grams);
  }
  for (const [key, grams] of sent) need(grams <= (net.get(key) ?? 0), 'more sent than harvested');
  return farm;
}

export function parseFarm(v: unknown): Farm {
  const f = record(v, 'contents');
  return checkFarm({
    beds: list(f.beds, LIMITS.beds, 'beds').map(parseBed),
    crops: list(f.crops, LIMITS.crops, 'crops').map(parseCrop),
    containers: list(f.containers, LIMITS.containers, 'containers').map(parseContainer),
    outlets: list(f.outlets, LIMITS.outlets, 'destinations').map(parseOutlet),
    picks: list(f.picks, LIMITS.picks, 'crates').map(parsePick),
    dispatches: list(f.dispatches, LIMITS.dispatches, 'sent entries').map(parseDispatch),
  });
}

export const backupText = (farm: Farm, now: Date): string =>
  JSON.stringify({ app: APP, version: VERSION, savedAt: now.toISOString(), farm });

/** The farm in a backup file, or a RangeError that says what is wrong. Nothing partial is ever returned. */
export function parseBackup(raw: string): Farm {
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch {
    throw new RangeError('This file is not a Furrowlot backup.');
  }
  const d = record(doc, 'not a backup');
  need(d.app === APP, 'made by another app');
  need(d.version === VERSION, 'made by a newer version');
  return parseFarm(d.farm);
}
