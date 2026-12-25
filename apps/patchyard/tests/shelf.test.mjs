import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPlan } from '../src/core/plan.ts';
import { PLAN_KEY, createShelf } from '../src/core/shelf.ts';

/** A key-value store whose nth change can fail, as on a full disk. */
const disk = (data = new Map()) => ({
  data,
  failAt: Infinity,
  changes: 0,
  broken: false,
  keys() {
    if (this.broken) throw new Error('busy');
    return [...this.data.keys()];
  },
  get(k) {
    if (this.broken) throw new Error('busy');
    return this.data.get(k) ?? null;
  },
  set(k, v) {
    if (++this.changes >= this.failAt) throw new Error('full');
    this.data.set(k, v);
  },
  remove(k) {
    if (++this.changes >= this.failAt) throw new Error('full');
    this.data.delete(k);
  },
});
const a = newPlan('in', 'a1', 'A', 1);
const b = newPlan('cm', 'b1', 'B', 2);
const names = (d) =>
  createShelf(d)
    .open()
    .plans.map((p) => p.name)
    .sort();

test('plans survive a restart, newest change first, and other keys are left alone', () => {
  const d = disk(new Map([['other.key', 'x']]));
  const s = createShelf(d);
  s.open();
  assert.ok(s.put(a) && s.put(b));
  assert.deepEqual(createShelf(d).open(), { plans: [b, a], unreadable: 0, blocked: false });
  assert.ok(s.clear());
  assert.deepEqual([...d.data.keys()], ['other.key']);
});

test('a damaged plan is counted, kept, and never written over', () => {
  for (const bad of [
    '{"id":"a1"',
    'null',
    JSON.stringify({ ...a, usable: 1 }),
    JSON.stringify(b),
  ]) {
    const d = disk(new Map([[PLAN_KEY + 'a1', bad]]));
    const s = createShelf(d);
    assert.deepEqual(s.open(), { plans: [], unreadable: 1, blocked: false }, bad);
    assert.equal(s.put(a), false, 'same id as the damaged plan');
    assert.ok(s.put(b));
    assert.equal(d.data.get(PLAN_KEY + 'a1'), bad);
  }
});

test('when storage cannot be read nothing is written until it can', () => {
  const d = disk();
  createShelf(d).open();
  d.data.set(PLAN_KEY + 'a1', JSON.stringify(a));
  d.broken = true;
  const s = createShelf(d);
  assert.deepEqual(s.open(), { plans: [], unreadable: 0, blocked: true });
  assert.deepEqual(
    [s.put(b), s.remove('a1'), s.addAll([b]), s.clear()],
    [false, false, false, false],
  );
  assert.equal(d.changes, 0);
  d.broken = false;
  assert.deepEqual(s.open().plans, [a]);
  assert.ok(s.put(b));
});

test('a refused write says so and leaves the old version', () => {
  const d = disk();
  const s = createShelf(d);
  s.open();
  s.put(a);
  d.failAt = d.changes + 1;
  assert.equal(s.put({ ...a, name: 'Changed' }), false);
  assert.deepEqual(names(d), ['A']);
});

test('adding several is all or nothing', () => {
  for (const n of [1, 2]) {
    const d = disk();
    const s = createShelf(d);
    s.open();
    const set = d.set.bind(d);
    let writes = 0;
    d.set = (k, v) => {
      if (++writes === n) throw new Error('full');
      set(k, v);
    };
    assert.equal(s.addAll([a, b]), false);
    assert.equal(d.data.size, 0);
  }
  const d = disk();
  const s = createShelf(d);
  s.open();
  assert.ok(s.addAll([a, b]));
  assert.deepEqual(names(d), ['A', 'B']);
});

test('adding never replaces a saved plan', () => {
  const d = disk();
  const s = createShelf(d);
  s.open();
  s.put(a);
  assert.equal(s.addAll([b, { ...a, name: 'Imposter' }]), false);
  assert.deepEqual(names(d), ['A']);
});
