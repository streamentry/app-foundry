import { clashes } from './checks.ts';
import { buildTimeline, pairSeconds, secondsOf } from './timeline.ts';
import { personKey } from './programme.ts';
import { isAct, type Act, type House, type Item } from './types.ts';

/**
 * Suggests an order. No chance and no model: it starts from the teacher's own order and from orders grouped by setup, and
 * improves each by swapping and moving acts until nothing gets better. Fewer clashes count first, then less time, then
 * fewer acts moved. Breaks and pinned acts keep their places.
 */
export type Count = {
  /** People who are needed again too early. */
  readonly clashes: number;
  /** Times the stage has to be reset. */
  readonly changes: number;
  readonly seconds: number;
};
export type Suggestion = {
  readonly items: readonly Item[];
  readonly before: Count;
  readonly after: Count;
  /** Seconds. Can be below zero when keeping people apart costs time. */
  readonly saved: number;
  readonly moved: number;
  readonly pinned: number;
};

/** Enough for every programme that fits an afternoon, and an end for those that do not. */
const TRIES = 9_000;

function count(items: readonly Item[], house: House): Count {
  const timeline = buildTimeline(items, house);
  const reset = timeline.rows.filter(
    ({ change: { from, to } }) => from !== null && to !== null && from !== to,
  );
  return {
    clashes: clashes(timeline, house).length,
    changes: reset.length,
    seconds: timeline.seconds,
  };
}

type Score = readonly [clashes: number, seconds: number, moved: number];
const better = (a: Score, b: Score): boolean =>
  a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2];

/**
 * The rules of `clashes` and `changeBefore` once more, over plain numbers. Thousands of orders are tried on a phone without a
 * compiler for hot code, so names and tables are looked up before and not for every try. A test holds the two together.
 * An order is a list of positions in the original programme.
 */
function scorer(items: readonly Item[], house: House): (order: readonly number[]) => Score {
  const { walkOn, rest } = house.rules;
  const setups = [...new Set(items.filter(isAct).map((i) => i.setupId))];
  const cost = setups.map((a) => setups.map((b) => pairSeconds(house, a, b)));
  const setup = items.map((i) => (isAct(i) ? setups.indexOf(i.setupId) : -1));
  const own = items.map((i) => (isAct(i) ? (i.change ?? -1) : -1));
  const long = items.map((i) => secondsOf(i, house));
  const isInterval = items.map((i) => i.kind === 'interval');
  const hides = items.map((i) => (i.kind === 'welcome' || i.kind === 'interval' ? i.seconds : 0));

  const people: string[] = [];
  const cast = items.map((item) => {
    if (!isAct(item)) return [];
    const performers = new Set(item.performers.map(personKey).filter((k) => k !== ''));
    const helper = personKey(item.accompanist);
    const all = helper === '' || performers.has(helper) ? performers : [...performers, helper];
    return [...all].map((key) => {
      if (!people.includes(key)) people.push(key);
      return { who: people.indexOf(key), performs: performers.has(key) };
    });
  });
  const lastIndex = people.map(() => -1);
  const lastEnd = people.map(() => 0);
  const lastPerformed = people.map(() => false);

  return (order) => {
    lastIndex.fill(-1);
    let now = 0;
    let clash = 0;
    let moved = 0;
    let stage = -1;
    let hidden = 0;
    for (let index = 0; index < order.length; index += 1) {
      const i = order[index] ?? 0;
      const set = setup[i] ?? -1;
      let gap = 0;
      if (set < 0) {
        gap = index === 0 || isInterval[i] ? 0 : walkOn;
        hidden += hides[i] ?? 0;
      } else {
        const typed = own[i] ?? -1;
        if (typed >= 0) gap = typed;
        else if (index === 0) gap = 0;
        else if (stage < 0) gap = walkOn;
        else {
          const full = cost[stage]?.[set] ?? 0;
          gap = stage === set ? full : Math.max(Math.min(walkOn, full), full - hidden);
        }
        stage = set;
        hidden = 0;
      }
      const at = now + gap;
      now = at + (long[i] ?? 0);
      moved += Math.abs(i - index);
      for (const { who, performs } of cast[i] ?? []) {
        const seen = lastIndex[who] ?? -1;
        if (seen >= 0 && (performs || lastPerformed[who]))
          if (seen === index - 1 || at - (lastEnd[who] ?? 0) < rest * 60) clash += 1;
        lastIndex[who] = index;
        lastEnd[who] = now;
        lastPerformed[who] = performs;
      }
    }
    return [clash, now, moved];
  };
}

/** The free acts grouped by setup, one order for each setup that could come first; next is always the nearest one. */
function groupings(items: readonly Item[], free: readonly number[], house: House): number[][] {
  const setupAt = (at: number): string => (items[at] as Act).setupId;
  const groups = [...new Set(free.map(setupAt))];
  return groups.map((first) => {
    const order: number[] = [];
    let left = groups;
    let now = first;
    while (left.length > 0) {
      const group = now;
      order.push(...free.filter((at) => setupAt(at) === group));
      left = left.filter((id) => id !== group);
      now = left.reduce(
        (best, id) => (pairSeconds(house, group, id) < pairSeconds(house, group, best) ? id : best),
        left[0] ?? group,
      );
    }
    return order;
  });
}

type Try = { readonly acts: readonly number[]; readonly score: Score };

/** Swaps and moves acts until nothing gets better, or the tries are used up. */
function improve(from: Try, tries: number, score: (acts: readonly number[]) => Score): Try {
  let best = from;
  let left = tries;
  const attempt = (acts: readonly number[]): boolean => {
    left -= 1;
    const s = score(acts);
    if (!better(s, best.score)) return false;
    best = { acts, score: s };
    return true;
  };
  const count = from.acts.length;
  for (let improved = true; improved && left > 0;) {
    improved = false;
    for (let i = 0; i < count && left > 0; i += 1)
      for (let j = 0; j < count && left > 0; j += 1) {
        if (i < j && attempt(swap(best.acts, i, j))) improved = true;
        if (i !== j && attempt(shift(best.acts, i, j))) improved = true;
      }
  }
  return best;
}

export function suggest(items: readonly Item[], house: House): Suggestion | null {
  const slots = items.flatMap((item, at) => (isAct(item) && !item.pinned ? [at] : []));
  if (slots.length < 2) return null;
  const whole = scorer(items, house);
  const everyPlace = items.map((_, at) => at);
  const place = (acts: readonly number[]): readonly number[] => {
    const order = [...everyPlace];
    slots.forEach((slot, i) => (order[slot] = acts[i] ?? slot));
    return order;
  };
  const score = (acts: readonly number[]): Score => whole(place(acts));

  const original: Try = { acts: slots, score: score(slots) };
  const starts = [slots, ...groupings(items, slots, house)];
  const share = Math.floor(TRIES / starts.length);
  const best = starts
    .map((acts) => improve({ acts, score: score(acts) }, share, score))
    .reduce((a, b) => (better(b.score, a.score) ? b : a), original);
  const [clashesNow, secondsNow] = original.score;
  const worthIt =
    best.score[0] < clashesNow || (best.score[0] === clashesNow && best.score[1] < secondsNow);
  if (!worthIt) return null;

  const order = place(best.acts).map((at) => items[at] as Item);
  const [before, after] = [count(items, house), count(order, house)];
  return {
    items: order,
    before,
    after,
    saved: before.seconds - after.seconds,
    moved: order.filter((item, at) => item !== items[at]).length,
    pinned: items.filter((i) => isAct(i) && i.pinned).length,
  };
}

const swap = (acts: readonly number[], i: number, j: number): readonly number[] => {
  const next = [...acts];
  next[i] = acts[j] ?? 0;
  next[j] = acts[i] ?? 0;
  return next;
};
const shift = (acts: readonly number[], from: number, to: number): readonly number[] => {
  const next = [...acts];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
