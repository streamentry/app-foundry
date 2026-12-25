import { dayOf } from './days.ts';
import { isRunning, toTheEnd } from './run.ts';
import { isAct, type Recital } from './types.ts';

/** When the app has done its job once. The review request counts these and nothing else. */
const REAL_PROGRAMME = 3;

export type Paper = 'programme' | 'call-sheet' | 'text' | 'csv';

/** A recital of the teacher's own has just been run to its end. */
export function runCounts(before: Recital, after: Recital): boolean {
  if (after.sample || toTheEnd(before) || !toTheEnd(after)) return false;
  const played = after.run?.marks.filter((m) => m.from !== null).map((m) => m.itemId) ?? [];
  const acts = after.items.filter((i) => isAct(i) && played.includes(i.id));
  return acts.length >= REAL_PROGRAMME;
}

/** Its programme or call sheet was handed over. */
export const paperCounts = (r: Recital, paper: Paper): boolean =>
  !r.sample &&
  (paper === 'programme' || paper === 'call-sheet') &&
  r.items.filter(isAct).length >= REAL_PROGRAMME;

/** Nobody is asked anything while a recital runs, or on the day of one. */
export const mayAsk = (recitals: readonly Recital[], now: number): boolean => {
  const today = dayOf(new Date(now));
  return !recitals.some((r) => isRunning(r) || (!r.sample && r.date === today));
};
