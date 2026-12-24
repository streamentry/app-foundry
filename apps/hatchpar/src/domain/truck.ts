import { MAX_CUSTOMERS, MAX_MILLI, UNITS } from './amount.ts';
import { daysBetween, isDate } from './dates.ts';
import { carry, closedDays, intoService, learn, serviceLength, suggest, totalOf, type Carried } from './demand.ts';
import type { Day, Item, Line, Milli, Outcome, Pitch, Truck, Unit } from './types.ts';

export const EMPTY_TRUCK: Truck = { items: [], pitches: [], days: [] };
export const MAX_ITEMS = 60;
export const MAX_PITCHES = 60;
export const MAX_DAYS = 4000;
export const MAX_NAME = 60;
export const MAX_KEEPS = 14;
export const CUSHIONS = [0, 5, 10, 20] as const;

function must(ok: boolean, message: string): asserts ok { if (!ok) throw new RangeError(message); }
const whole = (n: number, min: number, max: number): boolean => Number.isInteger(n) && n >= min && n <= max;
const cleaned = (name: string): string => name.trim().replace(/\s+/g, ' ');
const same = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();

function namedOnce<T extends { readonly id: string; readonly name: string }>(value: T, others: readonly T[]): T {
  const name = cleaned(value.name);
  must(name !== '' && name.length <= MAX_NAME, 'Enter a name.');
  must(!others.some((o) => o.id !== value.id && same(o.name, name)), `${name} is already on the list.`);
  return { ...value, name };
}

export const openDay = (t: Truck): Day | null => t.days.find((d) => d.closedAt === null) ?? null;
export const isUsed = (t: Truck, itemId: string): boolean => t.days.some((d) => d.closedAt !== null && d.lines.some((l) => l.itemId === itemId));

function lineFor(t: Truck, item: Item, day: Omit<Day, 'lines'>, cushion: number, old?: Line): Line {
  const carried = carry(t, item, day.date);
  const have = old?.counted ? old.have : carried && !carried.late ? carried.milli : 0;
  const haveFrom = have > 0 && carried ? carried.from : null;
  const suggested = Math.min(MAX_MILLI, suggest({ rate: learn(t, item, day.pitchId).rate, expected: day.expected, cushion, have, batch: item.batch }));
  const fixed = old !== undefined && (old.done || old.custom);
  return { itemId: item.id, name: item.name, unit: item.unit, have, counted: old?.counted ?? false, haveFrom, suggested, make: fixed ? old.make : suggested, custom: old?.custom ?? false, done: old?.done ?? false, out: null };
}

/** Works the open plan out again from the menu, the history and the plan's own numbers. */
function refit(t: Truck, cushion: number): Truck {
  const open = openDay(t);
  if (!open) return t;
  const lines = t.items.map((i) => lineFor(t, i, open, cushion, open.lines.find((l) => l.itemId === i.id)));
  return withDay(t, { ...open, lines });
}
const withDay = (t: Truck, day: Day): Truck => ({ ...t, days: t.days.map((d) => (d.id === day.id ? day : d)) });

function checkedItem(t: Truck, item: Item): Item {
  must(whole(item.batch, 1, MAX_MILLI), 'Enter a batch size above zero.');
  must(whole(item.guess, 1, MAX_MILLI), 'Enter an amount per 100 customers above zero.');
  must(whole(item.keeps, 0, MAX_KEEPS), 'Choose how long it keeps.');
  const split = (n: Milli): boolean => UNITS[item.unit].whole && n % 1000 !== 0;
  must(!split(item.batch), 'A batch needs a whole number.');
  return namedOnce(item, t.items);
}
export function addItem(t: Truck, item: Item, cushion: number): Truck {
  must(t.items.length < MAX_ITEMS, `The menu holds ${MAX_ITEMS} items.`);
  must(!t.items.some((i) => i.id === item.id), 'That item is already on the list.');
  return refit({ ...t, items: [...t.items, checkedItem(t, item)] }, cushion);
}
export function updateItem(t: Truck, item: Item, cushion: number): Truck {
  const old = t.items.find((i) => i.id === item.id);
  must(old !== undefined, 'That item was deleted.');
  must(old.unit === item.unit || !isUsed(t, item.id), 'The unit is fixed once a day has used it.');
  const open = openDay(t);
  // Counts typed in the old unit mean nothing in the new one.
  const base = old.unit !== item.unit && open ? withDay(t, { ...open, lines: open.lines.filter((l) => l.itemId !== item.id) }) : t;
  return refit({ ...base, items: base.items.map((i) => (i.id === item.id ? checkedItem(t, item) : i)) }, cushion);
}
export function removeItem(t: Truck, id: string): Truck {
  const open = openDay(t);
  const next = { ...t, items: t.items.filter((i) => i.id !== id) };
  return open ? withDay(next, { ...open, lines: open.lines.filter((l) => l.itemId !== id) }) : next;
}

const goodHours = (start: number, end: number): boolean => whole(start, 0, 1439) && whole(end, 0, 1439) && start !== end;
/** Adds or replaces a pitch. A rename follows into the open plan. */
export function savePitch(t: Truck, pitch: Pitch, cushion: number): Truck {
  const known = t.pitches.some((x) => x.id === pitch.id);
  must(known || t.pitches.length < MAX_PITCHES, `The app holds ${MAX_PITCHES} pitches.`);
  must(goodHours(pitch.start, pitch.end), 'Opening and closing time must differ.');
  const p = namedOnce(pitch, t.pitches);
  const open = openDay(t);
  const next = { ...t, pitches: known ? t.pitches.map((x) => (x.id === p.id ? p : x)) : [...t.pitches, p] };
  return refit(open?.pitchId === p.id ? withDay(next, { ...open, pitchName: p.name }) : next, cushion);
}
export function removePitch(t: Truck, id: string): Truck {
  must(openDay(t)?.pitchId !== id, 'The open plan uses this pitch. Close or delete that day first.');
  return { ...t, pitches: t.pitches.filter((p) => p.id !== id) };
}

export interface PlanInput { readonly date: string; readonly pitchId: string; readonly expected: number; readonly start: number; readonly end: number }
function checkedPlan(t: Truck, p: PlanInput): Omit<PlanInput, 'pitchId'> & { pitchId: string; pitchName: string } {
  const pitch = t.pitches.find((x) => x.id === p.pitchId);
  must(pitch !== undefined, 'Choose a pitch.');
  must(isDate(p.date), 'Choose a day.');
  must(whole(p.expected, 1, MAX_CUSTOMERS), 'Enter how many customers you expect.');
  must(goodHours(p.start, p.end), 'Opening and closing time must differ.');
  return { date: p.date, pitchId: pitch.id, pitchName: pitch.name, expected: p.expected, start: p.start, end: p.end };
}
export function startPlan(t: Truck, input: PlanInput & { readonly id: string }, cushion: number): Truck {
  must(openDay(t) === null, 'Close the open day first.');
  must(t.items.length > 0, 'Add a menu item first.');
  must(t.days.length < MAX_DAYS, `The app holds ${MAX_DAYS} days. Delete old ones in History.`);
  const day: Day = { id: input.id, ...checkedPlan(t, input), actual: null, closedAt: null, lines: [] };
  return refit({ ...t, days: [...t.days, day] }, cushion);
}
export function editPlan(t: Truck, id: string, input: PlanInput, cushion: number): Truck {
  const open = openDay(t);
  must(open?.id === id, 'That day is already closed.');
  return refit(withDay(t, { ...open, ...checkedPlan(t, input) }), cushion);
}
export const setCushion = (t: Truck, cushion: number): Truck => refit(t, cushion);
export const removeDay = (t: Truck, id: string, cushion: number): Truck => refit({ ...t, days: t.days.filter((d) => d.id !== id) }, cushion);

function editLine(t: Truck, dayId: string, itemId: string, edit: (l: Line) => Line): Truck {
  const open = openDay(t);
  must(open?.id === dayId && open.lines.some((l) => l.itemId === itemId), 'That day is already closed.');
  return withDay(t, { ...open, lines: open.lines.map((l) => (l.itemId === itemId ? edit(l) : l)) });
}
const inRange = (n: Milli, unit: Unit): boolean => whole(n, 0, MAX_MILLI) && (!UNITS[unit].whole || n % 1000 === 0);
/** Runs on every keystroke, so only this item is worked out again. */
export function setHave(t: Truck, dayId: string, itemId: string, have: Milli, cushion: number): Truck {
  const item = t.items.find((i) => i.id === itemId);
  const open = openDay(t);
  return editLine(t, dayId, itemId, (l) => {
    must(inRange(have, l.unit) && item !== undefined && open !== null, 'Enter what is on hand.');
    return lineFor(t, item, open, cushion, { ...l, have, counted: true });
  });
}
/** Forgets a typed count and follows the last service again. */
export const resetHave = (t: Truck, dayId: string, itemId: string, cushion: number): Truck => refit(editLine(t, dayId, itemId, (l) => ({ ...l, counted: false })), cushion);
/** The leftovers of the last service that had this item were thrown away after all. */
export function binLeftover(t: Truck, itemId: string, date: string, cushion: number): Truck {
  const day = closedDays(t).find((d) => d.date <= date && d.lines.some((l) => l.itemId === itemId));
  if (!day) return t;
  return refit(withDay(t, { ...day, lines: day.lines.map((l) => (l.itemId === itemId && l.out ? { ...l, out: { ...l.out, kept: false, from: null } } : l)) }), cushion);
}
export interface Spoiled { readonly line: Line; readonly carried: Carried; /** Past the limit already, not only by the day of the plan. */ readonly lateNow: boolean }
/** Kept leftovers this plan may not use. Asked about until the owner uses them anyway or says they were binned. */
export const spoiled = (t: Truck, day: Day, today: string): Spoiled[] => day.lines.flatMap((line) => {
  const item = t.items.find((i) => i.id === line.itemId);
  const carried = item && !(line.counted && line.have > 0) ? carry(t, item, day.date) : null;
  return item && carried?.late ? [{ line, carried, lateNow: daysBetween(carried.from, today) > item.keeps }] : [];
});
/** What is missing from a pan that was made before the plan grew. A number the owner set is left alone. */
export const moreNeeded = (l: Line): Milli => (l.done && !l.custom ? Math.max(0, l.suggested - l.make) : 0);
/** Null goes back to the suggestion. */
export function setMake(t: Truck, dayId: string, itemId: string, make: Milli | null): Truck {
  return editLine(t, dayId, itemId, (l) => {
    if (make === null) return { ...l, make: l.suggested, custom: false, done: l.done && l.suggested > 0 };
    must(inRange(make, l.unit), 'Enter how much to make.');
    return { ...l, make, custom: make !== l.suggested, done: l.done && make > 0 };
  });
}
export const setDone = (t: Truck, dayId: string, itemId: string, done: boolean): Truck =>
  editLine(t, dayId, itemId, (l) => ({ ...l, done: done && l.make > 0, make: done || l.custom ? l.make : l.suggested }));
/** Everything planned was made after all. */
export function setAllDone(t: Truck, dayId: string): Truck {
  const open = openDay(t);
  return open?.id === dayId ? withDay(t, { ...open, lines: open.lines.map((l) => ({ ...l, done: l.make > 0 })) }) : t;
}

export function outcomeError(day: Pick<Day, 'start' | 'end'>, line: Line, o: Pick<Outcome, 'left' | 'soldAt'>): string | null {
  if (!inRange(o.left, line.unit) || o.left > totalOf(line)) return 'More left than you had.';
  if (o.soldAt === null) return null;
  if (o.left !== 0) return 'It cannot run out and be left over.';
  const into = whole(o.soldAt, 0, 1439) ? intoService(day.start, o.soldAt) : 0;
  return into > 0 && into <= serviceLength(day.start, day.end) ? null : 'Choose a time during the service.';
}

/** `old`: some of what is kept was already left over before this service. Unknown counts as yes. */
export interface Result { readonly left: Milli; readonly soldAt: number | null; readonly kept: boolean; readonly old?: boolean }
export interface Close {
  readonly actual: number;
  /** When it really ended: an early finish changes what "ran out at one" means. */
  readonly end: number;
  readonly outs: Readonly<Record<string, Result>>;
  /** Items that were made although they were not ticked. */
  readonly made: readonly string[];
}

function outcomeOf(day: Day, l: Line, r: Result): Outcome {
  const kept = r.left > 0 && r.kept;
  // More left than was made means some of it must be old, whatever was answered.
  const older = l.have > 0 && l.haveFrom !== null && (!l.done || r.left > l.make || r.old !== false);
  return { left: r.left, soldAt: r.soldAt, kept, from: !kept ? null : older ? l.haveFrom : day.date };
}

/** Records what happened, or corrects a day that is already closed. An open list is worked out again from it. */
export function closeDay(t: Truck, dayId: string, c: Close, now: number, cushion: number): Truck {
  const found = t.days.find((d) => d.id === dayId);
  must(found !== undefined, 'That day was deleted.');
  must(whole(c.actual, 1, MAX_CUSTOMERS), 'Enter how many customers you served.');
  must(goodHours(found.start, c.end), 'Opening and closing time must differ.');
  const day: Day = { ...found, end: c.end, lines: found.lines.map((l) => (c.made.includes(l.itemId) && l.make > 0 ? { ...l, done: true } : l)) };
  const lines = day.lines.map((l) => {
    const r = c.outs[l.itemId];
    must(r !== undefined, `${l.name} has no result yet.`);
    const error = outcomeError(day, l, r);
    must(error === null, `${l.name}: ${error}`);
    return { ...l, out: outcomeOf(day, l, r) };
  });
  return refit(withDay(t, { ...day, actual: c.actual, lines, closedAt: day.closedAt ?? now }), cushion);
}

/** Makes an open plan whole again when the pitch or an item it uses could not be read. Healthy data is returned as it is. */
export function mend(t: Truck): Truck {
  const open = openDay(t);
  if (!open) return t;
  const lines = open.lines.filter((l) => t.items.some((i) => i.id === l.itemId && i.unit === l.unit));
  const lost = !t.pitches.some((p) => p.id === open.pitchId);
  if (!lost && lines.length === open.lines.length) return t;
  const next = lines.length === open.lines.length ? t : withDay(t, { ...open, lines });
  return lost ? { ...next, pitches: [...t.pitches, { id: open.pitchId, name: open.pitchName, start: open.start, end: open.end, createdAt: 0 }] } : next;
}

export interface Binned { readonly itemId: string; readonly name: string; readonly unit: Unit; readonly milli: Milli; readonly days: number }
/** Thrown away since a date, most often first. Units are not comparable, so nothing is added across items. */
export function binned(t: Truck, since: string): Binned[] {
  const out = new Map<string, Binned>();
  for (const day of closedDays(t)) {
    if (day.date < since) continue;
    for (const l of day.lines) {
      if (!l.out || l.out.kept || l.out.left <= 0) continue;
      const b = out.get(l.itemId);
      out.set(l.itemId, { itemId: l.itemId, name: b?.name ?? l.name, unit: l.unit, milli: (b?.milli ?? 0) + l.out.left, days: (b?.days ?? 0) + 1 });
    }
  }
  return [...out.values()].sort((a, b) => b.days - a.days || a.name.localeCompare(b.name));
}
