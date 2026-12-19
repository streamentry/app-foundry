import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, advance, routes } from '../src/core.ts';
test('partial set and skip', () => {
  const d = advance({ ...initial, index: 0 });
  assert.equal(d.count, 1);
  const n = advance(d, true);
  assert.deepEqual([n.count, n.index, n.done], [0, 1, 1]);
});
test('all routes stop at last rep', () => {
  routes.forEach((r, route) => {
    let d = { ...initial, index: 0, route };
    for (let i = 0; i < r.length * d.target; i++) d = advance(d);
    assert.equal(d.index, r.length);
    assert.equal(advance(d), d);
  });
});
