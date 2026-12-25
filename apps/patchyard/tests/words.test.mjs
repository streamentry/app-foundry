import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workOut } from '../src/core/cutlist.ts';
import { applyTemplate, newPlan } from '../src/core/plan.ts';
import { cutDetail, cutTitle, overText, planText } from '../src/core/words.ts';

const plan = () => ({ ...newPlan('in', 'p', 'Porch quilt', 0), spare: 0 });

test('a line is an instruction: strips first, then what to cut from them', () => {
  const [squares, binding] = workOut(plan()).fabrics[0].lines;
  assert.equal(cutTitle(squares, 'in'), '10 strips, 6 7/8 in wide');
  assert.equal(cutDetail(squares, 'in'), '60 squares of 6 7/8 in for triangles, 6 per strip');
  assert.equal(cutTitle(binding, 'in'), '7 strips, 2 1/2 in wide');
  assert.equal(cutDetail(binding, 'in'), 'Join for the binding');
});

test('borders and sashing say how long each piece must be', () => {
  // 4 x 4 blocks of 12 in, 2 in sashing, 6 in border. Inside the border: 4 x 12 + 3 x 2 = 54 in, + 1/2 in = 54 1/2 in.
  // Top and bottom run across both side borders: 54 + 12 = 66 in, + 1/2 in = 66 1/2 in.
  const p = {
    ...plan(),
    size: { kind: 'grid', across: 4, down: 4 },
    sash: { width: 32, fabric: 'b' },
    border: { width: 96, fabric: 'a' },
  };
  const r = workOut(p);
  const detail = (use) =>
    cutDetail(
      r.fabrics.flatMap((f) => f.lines).find((l) => l.uses.includes(use)),
      'in',
    );
  assert.equal(
    detail('border'),
    'Join end to end, then cut 2 pieces 54 1/2 in long for the sides and 2 pieces 66 1/2 in long for top and bottom',
  );
  assert.equal(
    detail('rows'),
    'Join end to end, then cut 3 pieces 54 1/2 in long for sashing between rows',
  );
  assert.equal(
    detail('sash'),
    '12 pieces of 2 1/2 × 12 1/2 in for sashing between blocks, 3 per strip',
  );
  const text = planText(p, r);
  for (const part of [
    '54 1/2 in long for the sides',
    '66 1/2 in long for top and bottom',
    '3 pieces 54 1/2 in long',
  ])
    assert.ok(text.includes(part), part);
});

test('one strip is one strip', () => {
  const p = applyTemplate(
    { ...plan(), size: { kind: 'grid', across: 1, down: 1 }, binding: { width: 0, fabric: 'a' } },
    'plain',
  );
  assert.equal(cutTitle(workOut(p).fabrics[0].lines[0], 'in'), '1 strip, 6 1/2 in wide');
});

test('the difference from the target is said in words', () => {
  assert.equal(overText(0, 0, 'in'), 'Exactly the size you asked for');
  assert.equal(overText(16, 0, 'in'), '1 in wider than asked');
  assert.equal(overText(-64, 32, 'in'), '4 in narrower, 2 in longer than asked');
  assert.equal(overText(null, null, 'in'), null);
});

test('the shared text holds the whole plan and marks what is cut', () => {
  const p = applyTemplate(plan(), 'nine');
  const r = workOut(p);
  const text = planText({ ...p, cut: [r.fabrics[0].lines[0].key] }, r);
  for (const part of [
    'Porch quilt',
    '60 × 72 in, 5 × 6 blocks of 12 in',
    'Seam 1/4 in',
    'BUY',
    'Indigo: ',
    'Backing: 3 7/8 yd',
    'CUT',
    '[x] ',
    '[ ] ',
    'SEW, THEN CUT',
    'Indigo, Cream, Indigo',
  ]) {
    assert.ok(text.includes(part), `${part}\n${text}`);
  }
  assert.ok(!/\bcm\b|\bm\b/.test(text), 'one unit system');
});

test('a metric plan never mentions inches or yards', () => {
  const p = applyTemplate({ ...newPlan('cm', 'p', 'Decke', 0) }, 'geese');
  const text = planText(p, workOut(p));
  assert.ok(!/\bin\b(?! )|\byd\b|\/\d/.test(text), text);
  assert.ok(text.includes('Seam 0.75 cm'));
});

test('a name with line breaks cannot forge lines in the shared text', () => {
  const p = { ...plan(), name: 'A\nBUY\nGold: 9 yd' };
  assert.ok(planText(p, workOut(p)).startsWith('A BUY Gold: 9 yd\n'));
});
