import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_TRUCK, addItem, removeItem, setDone, startPlan } from '../src/domain/truck.ts';
import { createVault } from '../src/domain/vault.ts';
import { item, serve, truckOf } from './kit.mjs';

/** A key-value store that can fail on the nth write, as a full disk or a kill would. */
const disk = () => ({ data: new Map(), failAt: Infinity, writes: 0,
  get(k) { return this.data.get(k) ?? null; }, keys() { return [...this.data.keys()]; },
  set(k, v) { if (++this.writes >= this.failAt) throw new Error('full'); this.data.set(k, v); },
  remove(k) { if (++this.writes >= this.failAt) throw new Error('full'); this.data.delete(k); } });
const open = (d) => { const v = createVault(d); return { v, s: v.load() }; };
const base = serve(truckOf(item('a'), item('b')), '2026-06-01');
const seeded = () => { const d = disk(); assert.ok(open(d).v.save(base)); return d; };
const INDEX = 'hatchpar.index.v1';

test('round trip', () => {
  const { s } = open(seeded());
  assert.deepEqual(s, { truck: base, lost: 0, blocked: false, aside: false });
  assert.deepEqual(open(disk()).s.truck, EMPTY_TRUCK);
});
test('ticking one pan rewrites one day, not the history', () => {
  const d = seeded();
  const { v, s } = open(d);
  let t = startPlan(s.truck, { id: 'p', date: '2026-06-02', pitchId: 'market', expected: 10, start: 660, end: 900 }, 0);
  assert.ok(v.save(t));
  d.writes = 0;
  t = setDone(t, 'p', 'a', true);
  assert.ok(v.save(t));
  assert.equal(d.writes, 3, 'new day, index, old day removed');
});
test('interrupted at any write, all of the old data or all of the new', () => {
  const next = removeItem(addItem(base, item('c'), 0), 'a');
  for (let n = 1; n <= 8; n++) {
    const d = seeded();
    const { v } = open(d);
    d.writes = 0; d.failAt = n;
    const said = v.save(next);
    d.failAt = Infinity;
    assert.deepEqual(open(d).s.truck, said ? next : base, `write ${n}`);
  }
});
test('one unreadable record is counted, kept on disk and survives later saves', () => {
  const d = seeded();
  const key = d.keys().find((k) => k.includes('item:a'));
  d.data.set(key, '{');
  const { v, s } = open(d);
  assert.deepEqual([s.lost, s.truck.items.length, s.truck.days.length], [1, 1, 1]);
  assert.ok(v.save(addItem(s.truck, item('c'), 0)));
  assert.equal(d.data.get(key), '{');
  assert.equal(open(d).s.lost, 1);
});
test('an unreadable index blocks writes until it is set aside', () => {
  for (const bad of ['["a', '{}', 'null', '{"entries":[1],"rev":1}']) {
    const d = seeded();
    d.data.set(INDEX, bad);
    const before = new Map(d.data);
    const { v, s } = open(d);
    assert.equal(s.blocked, true, bad);
    assert.equal(v.save(EMPTY_TRUCK), false);
    assert.equal(v.erase(), false);
    assert.deepEqual(d.data, before);
    assert.equal(v.setAside(), 'aside');
    assert.equal(d.data.get(`${INDEX}.unreadable`), bad);
    assert.equal(v.save(base), true);
    assert.equal(open(d).s.aside, true);
  }
});
test('erase leaves nothing behind', () => {
  const d = seeded();
  const { v } = open(d);
  assert.ok(v.erase());
  assert.deepEqual(d.keys(), [INDEX]);
  assert.deepEqual(open(d).s.truck, EMPTY_TRUCK);
});
