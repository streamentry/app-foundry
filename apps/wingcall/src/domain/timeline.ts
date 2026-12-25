import { clockAt, targetSpan } from './clock.ts';
import { isAct, type House, type Item, type Recital } from './types.ts';

export type Why = 'first' | 'same' | 'pair' | 'other' | 'own' | 'people' | 'hidden';
/** The gap before an item, and where it comes from. */
export type Change = {
  readonly seconds: number;
  readonly from: string | null;
  readonly to: string | null;
  readonly why: Why;
};
export type Row = {
  readonly item: Item;
  readonly change: Change;
  /** Seconds after the start of the programme. */
  readonly at: number;
  readonly end: number;
  readonly seconds: number;
  readonly guessed: boolean;
};
export type Timeline = {
  readonly rows: readonly Row[];
  readonly seconds: number;
  readonly playing: number;
  readonly changing: number;
  readonly resting: number;
  /** Acts counted at the guess. */
  readonly guesses: number;
};

export function pairSeconds(house: House, a: string, b: string): number {
  if (a === b) return house.rules.walkOn;
  const own = house.pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  return own?.seconds ?? house.rules.change;
}

const known = (house: House, a: string, b: string): boolean =>
  house.pairs.some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));

/** Somebody speaks in front, or nobody looks: the stage can be set meanwhile. */
const hidesWork = (item: Item): boolean => item.kind === 'welcome' || item.kind === 'interval';

export function changeBefore(items: readonly Item[], index: number, house: House): Change {
  const item = items[index];
  const none: Change = { seconds: 0, from: null, to: null, why: 'first' };
  if (!item) return none;
  const { walkOn } = house.rules;
  if (!isAct(item)) {
    if (index === 0 || item.kind === 'interval') return none;
    return { seconds: walkOn, from: null, to: null, why: 'people' };
  }
  let hidden = 0;
  let before = index - 1;
  for (let other = items[before]; other && !isAct(other); other = items[before]) {
    if (hidesWork(other)) hidden += other.seconds;
    before -= 1;
  }
  const last = items[before];
  const from = last && isAct(last) ? last.setupId : null;
  const to = item.setupId;
  if (item.change !== null) return { seconds: item.change, from, to, why: 'own' };
  if (index === 0) return { ...none, to };
  if (from === null) return { seconds: walkOn, from, to, why: 'people' };
  const full = pairSeconds(house, from, to);
  if (from !== to && hidden > 0)
    return { seconds: Math.max(Math.min(walkOn, full), full - hidden), from, to, why: 'hidden' };
  return {
    seconds: full,
    from,
    to,
    why: from === to ? 'same' : known(house, from, to) ? 'pair' : 'other',
  };
}

export const secondsOf = (item: Item, house: House): number => item.seconds ?? house.rules.guess;

export function buildTimeline(items: readonly Item[], house: House): Timeline {
  let now = 0;
  let playing = 0;
  let changing = 0;
  const rows = items.map((item, index): Row => {
    const change = changeBefore(items, index, house);
    const seconds = secondsOf(item, house);
    const at = now + change.seconds;
    now = at + seconds;
    changing += change.seconds;
    if (isAct(item)) playing += seconds;
    return { item, change, at, end: now, seconds, guessed: item.seconds === null };
  });
  return {
    rows,
    seconds: now,
    playing,
    changing,
    resting: now - playing - changing,
    guesses: rows.filter((r) => r.guessed).length,
  };
}

/** `end` in minutes after midnight of the first day. `over` in minutes: above 0 too late, below 0 to spare. */
export type Verdict = { readonly end: number; readonly over: number | null };

export function verdict(recital: Pick<Recital, 'start' | 'target'>, timeline: Timeline): Verdict {
  const end = clockAt(recital.start, timeline.seconds, 'end');
  const span = recital.target === null ? null : targetSpan(recital.start, recital.target);
  return { end, over: span === null ? null : end - (recital.start + span) };
}
