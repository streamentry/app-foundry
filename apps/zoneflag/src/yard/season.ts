import { Refusal } from './change.ts';
import { isDay } from './day.ts';
import type { Day, SeasonKind, SeasonList, Yard } from './types.ts';

/** Three lists of things to look at. They say what, never when: the date is always the owner's. */
export const SEASON_WORDS: Readonly<Record<SeasonKind, string>> = {
  startup: 'Spring start-up',
  midseason: 'Mid-season check',
  winterize: 'Winterizing',
};
export type Task = { readonly id: string; readonly text: string };
export const TASKS: Readonly<Record<SeasonKind, readonly Task[]>> = {
  startup: [
    { id: 'water-on', text: 'Water on at the shut-off' },
    { id: 'drips', text: 'Backflow preventer and valve boxes dry' },
    { id: 'clock', text: 'Controller on, clock right' },
    { id: 'walk', text: 'Every station walked once' },
    { id: 'upright', text: 'Heads clear and upright' },
    { id: 'marks', text: 'New problems marked' },
  ],
  midseason: [
    { id: 'walk', text: 'Every station walked once' },
    { id: 'aim', text: 'Spray lands on plants, not on paving' },
    { id: 'clear', text: 'Grass cut back around the heads' },
    { id: 'runtimes', text: 'Run times noted as they are now' },
    { id: 'chart', text: 'Door chart still right' },
  ],
  winterize: [
    { id: 'water-off', text: 'Water off at the shut-off' },
    { id: 'lines', text: 'Lines emptied the way this system needs it' },
    { id: 'backflow', text: 'Backflow preventer seen to' },
    { id: 'controller', text: 'Controller switched to off' },
    { id: 'lids', text: 'Valve box lids closed' },
    { id: 'spring', text: 'Open problems left for spring noted' },
  ],
};

const edit = (y: Yard, kind: SeasonKind, next: (list: SeasonList) => SeasonList): Yard => ({
  ...y,
  season: { ...y.season, [kind]: next(y.season[kind]) },
});
export const leftOf = (y: Yard, kind: SeasonKind): number =>
  TASKS[kind].length - y.season[kind].ticked.length;

export function setSeasonDate(y: Yard, kind: SeasonKind, date: Day | null): Yard {
  if (date !== null && !isDay(date)) throw new Refusal('bad_day');
  return edit(y, kind, (l) => ({ ...l, date }));
}
export const tick = (y: Yard, kind: SeasonKind, task: string): Yard =>
  TASKS[kind].some((t) => t.id === task)
    ? edit(y, kind, (l) => ({
        ...l,
        ticked: l.ticked.includes(task) ? l.ticked.filter((t) => t !== task) : [...l.ticked, task],
      }))
    : y;
/** Puts the list away until next year: ticks and date go, the day it was finished stays. */
export const finishSeason = (y: Yard, kind: SeasonKind, today: Day): Yard =>
  edit(y, kind, () => ({ date: null, ticked: [], finishedOn: today }));
