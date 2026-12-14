import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countByKind, describeSeries, filterByKind, weightSeries } from '../src/domain/history.ts';
import { makeEvent } from '../src/domain/roster.ts';

let tick = 1_000;
const base = (id, date, extra = {}) => ({ id, animalId: 'a1', date, loggedAt: tick++, note: '', ...extra });
const feed = (id, date, outcome = 'eaten') => makeEvent({ ...base(id, date), kind: 'feed', item: 'Mouse', count: 1, outcome });
const shed = (id, date) => makeEvent({ ...base(id, date), kind: 'shed', shed: 'complete' });
const note = (id, date) => makeEvent({ ...base(id, date, { note: 'Logged' }), kind: 'note' });
const weight = (id, date, grams, loggedAt) => makeEvent({ ...base(id, date), loggedAt: loggedAt ?? tick++, kind: 'weight', grams, lengthMm: null });

test('countByKind returns a zero for every kind, including kinds with no entries', () => {
  const counts = countByKind([feed('f1', '2026-12-01'), feed('f2', '2026-12-02', 'refused')]);
  assert.deepEqual(counts, { feed: 2, shed: 0, weight: 0, care: 0, note: 0 });
  assert.deepEqual(countByKind([]), { feed: 0, shed: 0, weight: 0, care: 0, note: 0 });
});

test('filterByKind keeps input order and returns a new array for all', () => {
  const events = [note('n1', '2026-12-05'), feed('f1', '2026-12-04'), note('n2', '2026-12-03'), shed('s1', '2026-12-02')];
  const all = filterByKind(events, 'all');
  assert.notEqual(all, events);
  assert.deepEqual(all.map((e) => e.id), ['n1', 'f1', 'n2', 's1']);
  assert.deepEqual(filterByKind(events, 'note').map((e) => e.id), ['n1', 'n2']);
  assert.deepEqual(filterByKind(events, 'weight'), []);
});

test('weightSeries is null with zero or one weigh-in', () => {
  assert.equal(weightSeries([]), null);
  assert.equal(weightSeries([feed('f1', '2026-12-01'), weight('w1', '2026-12-01', 1200)]), null);
});

test('weightSeries runs oldest to newest', () => {
  const s = weightSeries([
    weight('w3', '2026-12-03', 1250),
    weight('w1', '2026-11-01', 1180),
    weight('w2', '2026-11-20', 1200),
  ]);
  assert.deepEqual(s.points.map((p) => p.date), ['2026-11-01', '2026-11-20', '2026-12-03']);
  assert.deepEqual(s.points.map((p) => p.grams), [1180, 1200, 1250]);
});

test('weightSeries keeps only the newest 12 weigh-ins by default', () => {
  const events = [];
  for (let i = 1; i <= 15; i++) {
    const day = String(i).padStart(2, '0');
    events.push(weight(`w${i}`, `2026-12-${day}`, 1000 + i));
  }
  const s = weightSeries(events);
  assert.equal(s.points.length, 12);
  assert.equal(s.points[0].date, '2026-12-04');
  assert.equal(s.points[11].date, '2026-12-15');
  assert.equal(s.min, 1004);
  assert.equal(s.max, 1015);
});

test('weightSeries orders same-date weigh-ins by when they were logged', () => {
  const s = weightSeries([
    weight('late', '2026-12-01', 1300, 5_000),
    weight('early', '2026-12-01', 1100, 1_000),
  ]);
  assert.deepEqual(s.points.map((p) => p.grams), [1100, 1300]);
});

test('weightSeries ignores non-weight entries', () => {
  const s = weightSeries([
    feed('f1', '2026-12-01'), shed('s1', '2026-12-02'), note('n1', '2026-12-03'),
    weight('w1', '2026-12-04', 900), weight('w2', '2026-12-05', 950),
  ]);
  assert.equal(s.points.length, 2);
  assert.deepEqual(s.points.map((p) => p.grams), [900, 950]);
});

test('weightSeries reports min and max over the returned points only', () => {
  const s = weightSeries([
    weight('w0', '2026-11-01', 5000),
    weight('w1', '2026-12-01', 1200),
    weight('w2', '2026-12-02', 1100),
    weight('w3', '2026-12-03', 1300),
  ], 3);
  assert.equal(s.points.length, 3);
  assert.equal(s.min, 1100);
  assert.equal(s.max, 1300);
});

test('describeSeries names the range and the latest weigh-in', () => {
  const s = weightSeries([weight('w1', '2026-12-01', 1180), weight('w2', '2026-12-08', 1250)]);
  assert.equal(describeSeries(s), '2 weigh-ins from 1,180 g to 1,250 g, latest 1,250 g');
});

test('describeSeries says all weigh-ins matched when min equals max', () => {
  const s = weightSeries([weight('w1', '2026-12-01', 1250), weight('w2', '2026-12-08', 1250), weight('w3', '2026-12-15', 1250)]);
  assert.equal(describeSeries(s), '3 weigh-ins, all 1,250 g');
});
