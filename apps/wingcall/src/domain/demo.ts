import { addDays, dayOf, minuteOf, momentOf } from './days.ts';
import { finish, start } from './run.ts';
import { sampleRecital } from './sample.ts';
import { changeBefore, secondsOf } from './timeline.ts';
import type { House, Recital } from './types.ts';

/**
 * What a build for store pictures holds (EXPO_PUBLIC_DEMO_SEED=1): the sample to plan, one that is being run right now and
 * one that is over. Everybody is still called Sample, and the runs are made with the same taps a teacher would make.
 */
const DAY = 1440;
const AHEAD = 12;
const AGO = 19;
/** Seconds the first tap came late. */
const LATE = 60;
/** Seconds more or less than planned: how long an item took, and the stage change before it. */
type Pace = { readonly length: number; readonly change: number };

/** The first `count` items one after another, and with `open` the one after them begun. `began` is the last start. */
function play(r: Recital, house: House, paces: readonly Pace[], count: number, open: boolean) {
  let now = momentOf(r.date, r.start) + LATE * 1000;
  let began = now;
  let recital = r;
  r.items.slice(0, open ? count + 1 : count).forEach((item, i) => {
    const pace = paces[i % paces.length] ?? { length: 0, change: 0 };
    if (i > 0) now += Math.max(5, changeBefore(r.items, i, house).seconds + pace.change) * 1000;
    began = now;
    recital = start(recital, house, now);
    if (i === count) return;
    now += Math.max(5, secondsOf(item, house) + pace.length) * 1000;
    recital = finish(recital, now);
  });
  return { recital, began };
}

const RUNNING: readonly Pace[] = [
  { length: 25, change: 0 },
  { length: 10, change: 5 },
  { length: 20, change: 15 },
  { length: -5, change: 10 },
];
const PLAYED = 4;
/** How long the act on stage has been playing, at least; up to a minute more, because a recital starts on a full minute. */
const INTO = 20;

/** It began so long ago that the fifth item is on stage at this moment. */
function running(now: number, house: House): Recital {
  const at = (minutesAgo: number): Recital => {
    const began = new Date(now - minutesAgo * 60_000);
    const first = minuteOf(began);
    return {
      ...sampleRecital(dayOf(began)),
      id: 'sample-running',
      name: 'Afternoon recital',
      start: first,
      target: (first + 75) % DAY,
    };
  };
  const base = at(0);
  const lead = play(base, house, RUNNING, PLAYED, true).began - momentOf(base.date, base.start);
  return play(at(Math.ceil((lead / 1000 + INTO) / 60)), house, RUNNING, PLAYED, true).recital;
}

const PAST: readonly Pace[] = [
  { length: 20, change: 0 },
  { length: -8, change: 10 },
  { length: 35, change: -5 },
  { length: 4, change: 20 },
  { length: -12, change: 5 },
];
const PAST_ITEMS = ['welcome', '7', '2', '10', '1', '3', '5', '11', 'awards'];

function finished(now: number, house: House): Recital {
  const sample = sampleRecital(addDays(dayOf(new Date(now)), -AGO));
  const items = PAST_ITEMS.flatMap((n) => sample.items.find((i) => i.id === `sample-${n}`) ?? []);
  const past: Recital = {
    ...sample,
    id: 'sample-finished',
    name: 'Studio evening',
    start: 18 * 60,
    target: 18 * 60 + 40,
    items,
  };
  return play(past, house, PAST, items.length, false).recital;
}

export const demoRecitals = (now: number, house: House): readonly Recital[] => [
  sampleRecital(addDays(dayOf(new Date(now)), AHEAD)),
  running(now, house),
  finished(now, house),
];
