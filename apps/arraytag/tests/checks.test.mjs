import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkJob, countJob } from '../src/model/checks.ts';
import { markOkay, removeStrand, swapModule, wire } from '../src/model/job.ts';
import { stem } from '../src/model/pattern.ts';
import { at, batch, mapped, must, NOW, put, roof, string } from './kit.mjs';

const kinds = (job) => checkJob(job).map((c) => `${c.kind}:${c.key ?? c.strandId}`);

test('a finished roof has nothing to check', () => {
  assert.deepEqual(checkJob(mapped('xxx x.x')), []);
  assert.deepEqual(countJob(mapped('xxx x.x')), { modules: 5, mapped: 5 });
});

test('a place without a module is not an empty place', () => {
  assert.deepEqual(kinds(roof('x.')), ['empty:S/0/0']);
});

test('both places of a repeated serial are listed and name each other', () => {
  const job = put(mapped('xxx'), 0, 2, batch(1));
  const twins = checkJob(job);
  assert.deepEqual(kinds(job), ['twin:S/0/0', 'twin:S/0/2']);
  assert.deepEqual(twins[0].others, ['S/0/2']);
});

test('a letter O typed for a zero stands out', () => {
  const job = put(mapped('xxxxxx'), 0, 3, 'JKM240O00004');
  assert.deepEqual(checkJob(job), [
    {
      kind: 'odd',
      key: 'S/0/3',
      serial: 'JKM240O00004',
      odd: { kind: 'sign', at: 7, want: 'digit' },
    },
  ]);
});

test('a mixed pallet is not an error: half and half has no odd one out', () => {
  let job = mapped('xxxxxxxx');
  for (const c of [0, 1, 2, 3]) job = put(job, 0, c, `LR5400W${c}`);
  assert.deepEqual(checkJob(job), []);
});

test('three modules are too few to call one odd', () => {
  assert.deepEqual(checkJob(put(mapped('xxx'), 0, 1, 'SHORT1')), []);
});

test('an odd serial that somebody confirmed is left alone until it changes', () => {
  let job = put(mapped('xxxxxx'), 0, 3, 'SPARE-0001');
  assert.deepEqual(kinds(job), ['odd:S/0/3']);
  job = must(markOkay(job, 'S', at(0, 3), NOW));
  assert.deepEqual(checkJob(job), []);
  assert.deepEqual(kinds(put(job, 0, 3, 'SPARE-0002')), ['odd:S/0/3']);
});

test('a string with more or fewer modules than planned is listed', () => {
  let job = string(string(mapped('xxx'), 'A', 2), 'B');
  job = must(wire(job, 'A', 'S/0/0', NOW));
  assert.deepEqual(checkJob(job), [{ kind: 'count', strandId: 'A', have: 1, want: 2 }]);
  job = must(wire(job, 'A', 'S/0/1', NOW));
  assert.deepEqual(checkJob(job), []);
  job = must(wire(job, 'A', 'S/0/2', NOW));
  assert.equal(checkJob(job)[0].have, 3);
  assert.deepEqual(checkJob(must(removeStrand(job, 'A', NOW))), []);
});

test('the old serial of a swapped module is free again; the new one counts', () => {
  const how = { fresh: batch(50), reason: 'claim', day: '2026-12-25', note: '' };
  let job = must(swapModule(mapped('xx'), 'S', at(0, 0), how, NOW));
  assert.deepEqual(checkJob(put(job, 0, 1, batch(1))), []);
  assert.deepEqual(kinds(put(job, 0, 1, batch(50))), ['twin:S/0/0', 'twin:S/0/1']);
});

test('the shared beginning of the neighbours is offered for typing', () => {
  assert.equal(stem(mapped('xxxx').faces[0], at(0, 3)), 'JKM24000000');
  assert.equal(
    stem(put(roof('xx'), 0, 0, 'JKM240001').faces[0], at(0, 1)),
    '',
    'one is no pattern',
  );
  let job = put(put(roof('xxx'), 0, 0, 'AAAA0001'), 0, 1, 'BBBB0001');
  assert.equal(stem(job.faces[0], at(0, 2)), '');
});

test('600 modules are checked quickly', () => {
  const big = mapped(Array(20).fill('x'.repeat(30)).join(' '));
  const from = performance.now();
  assert.deepEqual(checkJob(big), []);
  assert.ok(performance.now() - from < 60);
});
