import { create, finishBack, finishOut, shoot, skip } from '../../src/core/hire.ts';
import { shotPath } from '../../src/core/paths.ts';

/** 25 December 2026, 08:10 on the clock of whoever runs the tests. */
export const NOW = new Date(2026, 11, 25, 8, 10).getTime();
export const HOUR = 3_600_000;
export const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const must = (result) => {
  if (!result.ok) throw new Error(`refused: ${result.fault}`);
  return result.hire;
};
export const why = (result) => (result.ok ? 'ok' : result.fault);

let shots = 5000;
export const shotFor = (hire, over = {}) => {
  shots += 1;
  return {
    file: shotPath(hire.id, id(shots)),
    at: NOW,
    width: 1200,
    height: 1600,
    bytes: 300_000,
    ...over,
  };
};
export const draft = (over = {}) => ({
  thing: 'Mini excavator',
  firm: 'Northgate Hire',
  agreement: '',
  note: '',
  outAt: NOW,
  dueAt: null,
  deposit: null,
  ...over,
});
/** A hire with this many views named V1, V2 and so on. */
export const fresh = (n = 1, views = 3, over = {}) =>
  must(
    create(
      draft(over),
      Array.from({ length: views }, (_, i) => ({
        id: id(n * 100 + i),
        name: `V${i + 1}`,
        kind: 'side',
      })),
      id(n),
    ),
  );
export const withOut = (hire) =>
  hire.views.reduce((h, v) => must(shoot(h, 'out', v.id, shotFor(h))), hire);
export const away = (...args) => must(finishOut(withOut(fresh(...args)), NOW));
export const allBack = (hire) =>
  hire.views.reduce((h, v) => must(shoot(h, 'back', v.id, shotFor(h))), hire);
export const returned = (at = NOW, ...args) => must(finishBack(allBack(away(...args)), at));
export const skipAll = (hire) => hire.views.reduce((h, v) => must(skip(h, v.id, 'dark', '')), hire);
