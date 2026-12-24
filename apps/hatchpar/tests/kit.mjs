import { EMPTY_TRUCK, addItem, closeDay, savePitch, setDone, startPlan } from '../src/domain/truck.ts';

export const item = (id, extra = {}) => ({ id, name: id, unit: 'kg', batch: 1000, guess: 5000, keeps: 1, createdAt: 1, ...extra });
export const market = { id: 'market', name: 'Canal Market', start: 660, end: 900, createdAt: 1 };
export const night = { id: 'night', name: 'Night yard', start: 1200, end: 120, createdAt: 1 };
export const truckOf = (...items) => items.reduce((t, i) => addItem(t, i, 0), savePitch(savePitch(EMPTY_TRUCK, market, 0), night, 0));
/** One finished service. `outs`: item id to { left } or { soldAt }. Everything planned was made. */
export function serve(t, date, { pitch = market, expected = 100, actual = 100, outs = {}, cushion = 0, at = Date.parse(`${date}T18:00:00`) } = {}) {
  const id = `d-${date}-${pitch.id}`;
  let next = startPlan(t, { id, date, pitchId: pitch.id, expected, start: pitch.start, end: pitch.end }, cushion);
  for (const l of next.days.find((d) => d.id === id).lines) next = setDone(next, id, l.itemId, true);
  const lines = next.days.find((d) => d.id === id).lines;
  const out = Object.fromEntries(lines.map((l) => [l.itemId, { left: 0, soldAt: null, kept: false, ...outs[l.itemId] }]));
  return closeDay(next, id, { actual, end: pitch.end, outs: out, made: [] }, at, cushion);
}
