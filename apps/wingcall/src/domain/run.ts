import { momentOf } from './days.ts';
import { buildTimeline, changeBefore, secondsOf } from './timeline.ts';
import { isAct, type House, type Item, type Mark, type Recital, type Run } from './types.ts';

/**
 * The day itself. Every tap makes a new recital with one more moment written down, and everything on the screen is worked
 * out from those moments and the clock. That is why the app can be killed at any time. Marks follow the programme: the
 * n-th mark belongs to the n-th item, and only what has no mark yet can still be moved.
 */
const HOUR = 3_600_000;
const FAR = 6 * HOUR;
/** Nobody begins a recital more than an hour early, or three hours late. Then it is a rehearsal. */
const EARLY = HOUR;
const LATE = 3 * HOUR;

const marksOf = (r: Recital): readonly Mark[] => r.run?.marks ?? [];
const playing = (r: Recital): Mark | null => {
  const last = marksOf(r).at(-1);
  return last && last.from !== null && last.to === null && r.run?.endedAt === null ? last : null;
};
/** The last moment anything was written down. */
const lastMoment = (run: Run): number =>
  run.marks.reduce((latest, m) => Math.max(latest, m.to ?? m.from ?? 0), 0);

export const isRunning = (r: Recital): boolean => r.run !== null && r.run.endedAt === null;

export function offHours(r: Pick<Recital, 'date' | 'start'>, now: number): boolean {
  const late = now - momentOf(r.date, r.start);
  return late < -EARLY || late > LATE;
}

function begin(r: Recital, house: House, now: number): Run {
  const timeline = buildTimeline(r.items, house);
  const zero = momentOf(r.date, r.start);
  const rehearsal = offHours(r, now);
  return {
    zero: rehearsal ? now : zero,
    planned: timeline.seconds,
    plan: timeline.rows.map(({ item, at, seconds }) => ({ itemId: item.id, at, seconds })),
    rehearsal,
    marks: [],
    endedAt: null,
    seen: false,
  };
}

/** The run ends by itself with the last item, and is open again when that is taken back. */
const withMarks = (r: Recital, run: Run, marks: readonly Mark[]): Recital => {
  const last = marks.at(-1);
  const onStage = last !== undefined && last.from !== null && last.to === null;
  const next: Run = { ...run, marks, endedAt: null };
  const over = marks.length === r.items.length && !onStage;
  return { ...r, run: over ? { ...next, endedAt: lastMoment(next) || run.zero } : next };
};

const closed = (r: Recital): boolean => r.run !== null && r.run.endedAt !== null;

export function start(r: Recital, house: House, now: number): Recital {
  const next = r.items[marksOf(r).length];
  if (!next || playing(r) || closed(r)) return r;
  const run = r.run ?? begin(r, house, now);
  // A clock that was set back must not turn time around.
  const from = Math.max(now, lastMoment(run));
  return withMarks(r, run, [...run.marks, { itemId: next.id, from, to: null }]);
}

export function finish(r: Recital, now: number): Recital {
  const on = playing(r);
  if (!on || !r.run) return r;
  const to = Math.max(now, on.from ?? now);
  return withMarks(r, r.run, [...r.run.marks.slice(0, -1), { ...on, to }]);
}

/** The next act does not take place. */
export function skip(r: Recital, house: House, now: number): Recital {
  const next = r.items[marksOf(r).length];
  if (!next || playing(r) || closed(r)) return r;
  const run = r.run ?? begin(r, house, now);
  return withMarks(r, run, [...run.marks, { itemId: next.id, from: null, to: null }]);
}

/** The next act changes places with the one after it. */
export function later(r: Recital): Recital {
  const at = marksOf(r).length;
  const [next, after] = [r.items[at], r.items[at + 1]];
  if (!next || !after || closed(r)) return r;
  return { ...r, items: [...r.items.slice(0, at), after, next, ...r.items.slice(at + 2)] };
}

/** Takes the last tap back. The first one takes the run with it, and a run that was closed early is open again. */
export function undo(r: Recital): Recital {
  const last = marksOf(r).at(-1);
  if (!r.run || !last) return r;
  const neverEnded = last.from !== null && last.to === null;
  if (r.run.endedAt !== null && (neverEnded || r.run.marks.length < r.items.length))
    return { ...r, run: { ...r.run, endedAt: null } };
  const rest = r.run.marks.slice(0, -1);
  if (last.to !== null) return withMarks(r, r.run, [...rest, { ...last, to: null }]);
  return rest.length === 0 ? { ...r, run: null } : withMarks(r, r.run, rest);
}

/** Nobody has tapped for six hours: it was forgotten. */
export const isStale = (r: Recital, now: number): boolean =>
  isRunning(r) &&
  r.run !== null &&
  r.run.marks.length > 0 &&
  now - Math.max(lastMoment(r.run), r.run.zero) > FAR;

/** Ends the run before its last act. What nobody wrote down stays unknown. */
export function close(r: Recital, now: number): Recital {
  if (!r.run || closed(r)) return r;
  const done = isStale(r, now) ? r : finish(r, now);
  const run = done.run ?? r.run;
  return { ...done, run: { ...run, endedAt: lastMoment(run) || run.zero } };
}

/** Every item was played or skipped on purpose. */
export const toTheEnd = (r: Recital): boolean =>
  r.run !== null &&
  r.run.endedAt !== null &&
  r.run.marks.length === r.items.length &&
  r.run.marks.every((m) => m.from === null || m.to !== null);

export type Call = { readonly itemId: string; readonly at: number };
export type Live = {
  readonly phase: 'before' | 'playing' | 'between' | 'done';
  readonly nowId: string | null;
  /** Seconds the act on stage still has; below zero it is over its length. */
  readonly left: number;
  readonly nextId: string | null;
  /** Acts that should be waiting: due within the call, and always the one after the next. */
  readonly wings: readonly string[];
  readonly calls: readonly Call[];
  /** Predicted end, epoch ms. */
  readonly end: number;
  /** Predicted end against the planned one, in seconds. Above zero: behind. */
  readonly drift: number;
};

export function live(r: Recital, house: House, now: number): Live {
  const run = r.run ?? begin(r, house, now);
  // Before the first tap the printed time counts, also when it is days away. Long past, it says nothing any more.
  const printed = momentOf(r.date, r.start);
  const zero = r.run ? run.zero : now > printed && offHours(r, now) ? now : printed;
  const planned = zero + run.planned * 1000;
  const on = playing(r);
  const played = r.items.filter((_, i) => (run.marks[i]?.from ?? null) !== null);
  const rest: readonly Item[] = r.items.slice(run.marks.length);
  const onItem = on ? played.at(-1) : undefined;

  let cursor = lastMoment(run) || zero;
  let left = 0;
  if (on && onItem) {
    const due = (on.from ?? now) + secondsOf(onItem, house) * 1000;
    left = Math.round((due - now) / 1000);
    cursor = Math.max(now, due);
  }
  // Skipped acts are not in this list, so the stage is as the last played act left it.
  const order = [...played, ...rest];
  const calls = rest.map((item, i): Call => {
    const at = cursor + changeBefore(order, played.length + i, house).seconds * 1000;
    const from = i === 0 && !on ? Math.max(now, at) : at;
    cursor = from + secondsOf(item, house) * 1000;
    return { itemId: item.id, at: from };
  });
  const over = run.endedAt !== null || (r.items.length > 0 && rest.length === 0 && !on);
  const end = run.endedAt ?? cursor;
  const [next, ...others] = calls;
  const acts = new Set(rest.filter(isAct).map((i) => i.id));
  const waiting = others.filter((c) => acts.has(c.itemId));
  const due = waiting.filter((c) => c.at - now <= house.rules.callAhead * 60_000);
  return {
    phase: over ? 'done' : on ? 'playing' : run.marks.length === 0 ? 'before' : 'between',
    nowId: on?.itemId ?? null,
    left,
    nextId: over ? null : (next?.itemId ?? null),
    wings: over ? [] : (due.length > 0 ? due : waiting.slice(0, 1)).map((c) => c.itemId),
    calls: over ? [] : calls,
    end,
    drift: Math.round((end - planned) / 1000),
  };
}
