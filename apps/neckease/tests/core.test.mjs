import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, advance, stage } from '../src/core.ts';
test('no early credit and no auto-start', () => {
  const d = { ...initial, index: 0, end: 5100 };
  assert.equal(advance(d, 5099), d);
  const next = advance(d, 5100);
  assert.equal(stage(next), 'Turn right');
  assert.equal(next.done, 1);
  assert.equal(next.end, 0);
  assert.equal(advance(next, 6000), next);
});
test('skip alternate turns without credit', () => {
  let d = { ...initial, index: 0, cycles: 3 };
  for (let i = 0; i < 6; i++) d = advance(d, 10, true);
  assert.equal(stage(d), 'Open chest');
  assert.equal(d.done, 0);
});
