export const DAY = '2027-05-16';

export function act(id, over = {}) {
  return {
    kind: 'act',
    id,
    performers: [`Player ${id}`],
    accompanist: '',
    piece: `Piece ${id}`,
    composer: 'Anon',
    seconds: 180,
    setupId: 'piano',
    needs: [],
    level: null,
    change: null,
    pinned: false,
    ...over,
  };
}
export const pause = (id, kind = 'interval', seconds = 900) => ({ kind, id, title: '', seconds });

/** Piano, violin, cello. Piano to violin takes 60 s, piano to cello 120 s, everything else 90 s, same setup 20 s. */
export const HOUSE = {
  setups: [
    { id: 'piano', name: 'Piano', gel: 0 },
    { id: 'violin', name: 'Violin + piano', gel: 1 },
    { id: 'cello', name: 'Cello + piano', gel: 2 },
  ],
  pairs: [
    { a: 'piano', b: 'violin', seconds: 60 },
    { a: 'cello', b: 'piano', seconds: 120 },
  ],
  rules: { walkOn: 20, change: 90, guess: 180, rest: 5, intervalAfter: 60, callAhead: 10 },
};
export function recital(items, over = {}) {
  return {
    id: 'r1',
    name: 'Winter recital',
    date: DAY,
    start: 15 * 60,
    target: null,
    venue: 'Town hall',
    items,
    run: null,
    sample: false,
    ...over,
  };
}
export const ids = (items) => items.map((i) => i.id).join(' ');
/** Freezes all the way down, so that a change in place throws. */
export function frozen(v) {
  if (typeof v === 'object' && v !== null) Object.values(v).forEach(frozen);
  return Object.freeze(v);
}
