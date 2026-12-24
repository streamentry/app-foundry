import { daysBetween, weekday } from './dates.ts';
import type { Day, Item, Line, Milli, Truck } from './types.ts';

const DAY_MIN = 1440;
/** An item gone in the first minutes says little about the rest of the service, so it counts at most four times over. */
const LEAST_SERVED = 0.25;
const RECENT = 6;
const FADE = 0.8;

export const serviceLength = (start: number, end: number): number => (end > start ? end - start : end - start + DAY_MIN);
/** Minutes into the service; counts forward over midnight. */
export const intoService = (start: number, minute: number): number => (minute >= start ? minute - start : minute - start + DAY_MIN);
export const totalOf = (l: Line): Milli => l.have + (l.done ? l.make : 0);

export interface Demand {
  /** What customers would have taken had it lasted. */
  readonly asked: Milli;
  readonly used: Milli;
  readonly soldOut: boolean;
  /** It ran out so early that the estimate was limited. */
  readonly capped: boolean;
}

/**
 * Used is not wanted: an item that ran out halfway was wanted by the second half too. Assumes customers arrive evenly
 * over the service, which the app states wherever it shows the number.
 */
export function demandOf(day: Day, line: Line): Demand | null {
  const total = totalOf(line);
  if (!line.out || !day.actual || total <= 0) return null;
  if (line.out.soldAt === null) return { asked: total - line.out.left, used: total - line.out.left, soldOut: false, capped: false };
  const share = intoService(day.start, line.out.soldAt) / serviceLength(day.start, day.end);
  const served = Math.min(1, Math.max(LEAST_SERVED, share));
  return { asked: Math.round(total / served), used: total, soldOut: true, capped: share < LEAST_SERVED };
}

export const newestFirst = (a: Day, b: Day): number => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.closedAt ?? 0) - (a.closedAt ?? 0));
const sorted = new WeakMap<readonly Day[], readonly Day[]>();
/** Finished days, newest first. Remembered per list of days: working out one plan asks for it for every item. */
export function closedDays(t: Truck): readonly Day[] {
  const known = sorted.get(t.days);
  if (known) return known;
  const days = t.days.filter((d) => d.closedAt !== null).sort(newestFirst);
  sorted.set(t.days, days);
  return days;
}

export interface Sample { readonly date: string; readonly pitchId: string; readonly pitchName: string; /** Per 100 customers. */ readonly rate: number; readonly soldOut: boolean; readonly capped: boolean }

/** What past services say about one item, newest first. */
export const samplesOf = (t: Truck, itemId: string): Sample[] => closedDays(t).flatMap((day) => {
  const line = day.lines.find((l) => l.itemId === itemId);
  const d = line && demandOf(day, line);
  return d ? [{ date: day.date, pitchId: day.pitchId, pitchName: day.pitchName, rate: (d.asked * 100) / day.actual!, soldOut: d.soldOut, capped: d.capped }] : [];
});

export interface Learned {
  /** Per 100 customers. */
  readonly rate: number;
  readonly source: 'pitch' | 'all' | 'guess';
  /** The services behind the rate, newest first. */
  readonly used: readonly Sample[];
  readonly low: number;
  readonly high: number;
}

/** Two days at this pitch are enough to prefer it; until then every pitch counts, and before that the owner's guess. */
export function learn(t: Truck, item: Item, pitchId: string): Learned {
  const seen = samplesOf(t, item.id);
  const here = seen.filter((s) => s.pitchId === pitchId);
  const source = here.length >= 2 ? 'pitch' : seen.length > 0 ? 'all' : 'guess';
  if (source === 'guess') return { rate: item.guess, source, used: [], low: item.guess, high: item.guess };
  const used = (source === 'pitch' ? here : seen).slice(0, RECENT);
  let sum = 0;
  let weights = 0;
  used.forEach((s, i) => { const w = FADE ** i; sum += s.rate * w; weights += w; });
  const rates = used.map((s) => s.rate);
  return { rate: sum / weights, source, used, low: Math.min(...rates), high: Math.max(...rates) };
}

/** With nothing on hand it is at least one batch: an item nobody took once would otherwise never be offered again. */
export function suggest({ rate, expected, cushion, have, batch }: { rate: number; expected: number; cushion: number; have: Milli; batch: Milli }): Milli {
  const short = (rate * expected * (100 + cushion)) / 10_000 - have;
  // The small allowance keeps rounding dust from adding a whole batch.
  const batches = short <= 0 ? 0 : Math.max(0, Math.ceil(short / batch - 1e-6));
  return Math.max(batches, have > 0 ? 0 : 1) * batch;
}

export interface Carried { readonly milli: Milli; /** The day the oldest of it was made. */ readonly from: string; /** Older than the owner said this item keeps. */ readonly late: boolean }

/** Kept leftovers from the newest service that had this item. */
export function carry(t: Truck, item: Item, date: string): Carried | null {
  const last = closedDays(t).find((d) => d.date <= date && d.lines.some((l) => l.itemId === item.id));
  const line = last?.lines.find((l) => l.itemId === item.id);
  if (!last || !line?.out?.kept || line.out.left <= 0) return null;
  const from = line.out.from ?? last.date;
  return { milli: line.out.left, from, late: daysBetween(from, date) > item.keeps };
}

const median = (n: readonly number[]): number => {
  const s = [...n].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
};

/** Customers to expect: the last four of this weekday at the pitch, or of the pitch. Null when it has no history. */
export function customersGuess(t: Truck, pitchId: string, date: string): number | null {
  const here = closedDays(t).filter((d) => d.pitchId === pitchId);
  const same = here.filter((d) => weekday(d.date) === weekday(date));
  const used = (same.length > 0 ? same : here).slice(0, 4).map((d) => d.actual!);
  return used.length > 0 ? median(used) : null;
}
