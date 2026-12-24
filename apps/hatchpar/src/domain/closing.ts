import { WHY, parseAmount, parseCount } from './amount.ts';
import { serviceLength, totalOf } from './demand.ts';
import { outcomeError, type Result } from './truck.ts';
import type { Day, Line, Milli } from './types.ts';

/** What the owner has answered so far about one item. `even`: it lasted and nothing was left. */
export interface Answer {
  readonly how: 'left' | 'even' | 'out' | null; readonly left: string; readonly kept: boolean | null; readonly soldAt: number | null;
  /** Some of what is kept was already there before this service. */
  readonly old: boolean | null;
}
export interface Closing { readonly dayId: string; readonly customers: string; /** The plan's hours when counting began. */ readonly hours: string; readonly end: number; readonly made: readonly string[]; readonly answers: Readonly<Record<string, Answer>> }

/** The day as the owner describes it now: when it ended and what was made after all. */
export const asClosed = (day: Day, c: Closing): Day => ({ ...day, end: c.end, lines: day.lines.map((l) => (c.made.includes(l.itemId) && l.make > 0 ? { ...l, done: true } : l)) });

/** An hour before the end, on a quarter hour: where the time starts from once the owner touches it. */
export function firstTime(day: Day): number {
  const back = Math.min(60, Math.floor(serviceLength(day.start, day.end) / 2));
  const at = (day.end - back + 1440) % 1440;
  const grid = Math.floor(at / 15) * 15;
  const inside = (minute: number): boolean => outcomeError(day, { ...day.lines[0]!, have: 1000, make: 0 }, { left: 0, soldAt: minute }) === null;
  return inside(grid) ? grid : at;
}

function answerOf(l: Line): Answer {
  const o = l.out;
  const none: Answer = { how: null, left: '', kept: null, soldAt: null, old: null };
  if (!o || totalOf(l) <= 0) return none;
  if (o.soldAt !== null) return { ...none, how: 'out', soldAt: o.soldAt };
  return o.left === 0 ? { ...none, how: 'even' } : { ...none, how: 'left', left: String(o.left / 1000), kept: o.kept, old: o.kept ? o.from === l.haveFrom : null };
}
const hoursOf = (day: Day): string => `${day.start}-${day.end}`;
export const startClosing = (day: Day): Closing => ({ dayId: day.id, hours: hoursOf(day), customers: day.actual === null ? '' : String(day.actual), end: day.end, made: [], answers: Object.fromEntries(day.lines.map((l) => [l.itemId, answerOf(l)])) });

/** Items that were on board. The rest have nothing to answer. */
export const onBoard = (day: Day): Line[] => day.lines.filter((l) => totalOf(l) > 0);
const hasOld = (l: Line): boolean => l.have > 0 && l.haveFrom !== null;
/** Kept food can be all from today or partly from before. Only the owner knows, unless more is left than was made. */
export const canBeMixed = (l: Line, left: Milli): boolean => hasOld(l) && l.done && left <= l.make;

export type Checked = { readonly ok: true; readonly out: Result } | { readonly ok: false; readonly why: string };
export function check(day: Day, line: Line, a: Answer | undefined): Checked {
  const nothing = { left: 0, soldAt: null, kept: false, old: false };
  if (!a || a.how === null) return { ok: false, why: 'Choose what happened.' };
  if (a.how === 'even') return { ok: true, out: nothing };
  if (a.how === 'out') {
    if (a.soldAt === null) return { ok: false, why: 'Set when it ran out.' };
    const out = { ...nothing, soldAt: a.soldAt };
    const why = outcomeError(day, line, out);
    return why ? { ok: false, why } : { ok: true, out };
  }
  const left = parseAmount(a.left, line.unit);
  if (!left.ok) return { ok: false, why: WHY[left.why] };
  if (left.milli === 0) return { ok: true, out: nothing };
  const why = outcomeError(day, line, { left: left.milli, soldAt: null });
  if (why) return { ok: false, why };
  if (a.kept === null) return { ok: false, why: 'Kept or binned?' };
  if (a.kept && canBeMixed(line, left.milli) && a.old === null) return { ok: false, why: 'Is any of the older food in it?' };
  return { ok: true, out: { left: left.milli, soldAt: null, kept: a.kept, old: a.kept && hasOld(line) && (!canBeMixed(line, left.milli) || a.old === true) } };
}

/** The results, or how many answers are still missing. */
export function finish(planned: Day, c: Closing): { readonly actual: number | null; readonly outs: Readonly<Record<string, Result>>; readonly missing: number } {
  const day = asClosed(planned, c);
  const outs: Record<string, Result> = {};
  let missing = 0;
  for (const l of day.lines) {
    if (totalOf(l) <= 0) { outs[l.itemId] = { left: 0, soldAt: null, kept: false, old: false }; continue; }
    const r = check(day, l, c.answers[l.itemId]);
    if (r.ok) outs[l.itemId] = r.out; else missing++;
  }
  return { actual: parseCount(c.customers), outs, missing };
}

const isMinute = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1440;
/** A half-finished count for this day. Anything unreadable is dropped answer by answer. */
export function resume(day: Day, raw: string | null): Closing {
  const fresh = startClosing(day);
  if (raw === null) return fresh;
  try {
    const d = JSON.parse(raw) as { dayId?: unknown; customers?: unknown; hours?: unknown; end?: unknown; answers?: Record<string, Partial<Record<keyof Answer, unknown>>> } | null;
    if (!d || d.dayId !== day.id) return fresh;
    const answers = Object.fromEntries(day.lines.map((l) => {
      const base = fresh.answers[l.itemId]!;
      const a = d.answers?.[l.itemId];
      const how = a?.how === 'left' || a?.how === 'even' || a?.how === 'out' ? a.how : base.how;
      return [l.itemId, a ? {
        how, left: typeof a.left === 'string' ? a.left.slice(0, 9) : base.left, kept: typeof a.kept === 'boolean' ? a.kept : base.kept,
        soldAt: isMinute(a.soldAt) ? a.soldAt : base.soldAt, old: typeof a.old === 'boolean' ? a.old : base.old,
      } : base];
    }));
    return { dayId: day.id, hours: fresh.hours, customers: typeof d.customers === 'string' ? d.customers.slice(0, 5) : fresh.customers, end: d.hours === fresh.hours && isMinute(d.end) && d.end !== day.start ? d.end : fresh.end, made: [], answers };
  } catch {
    return fresh;
  }
}
