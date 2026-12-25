import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOST_VIEWS, cellTiles, cornerOf, stripMarks, viewsOf } from '../src/core/drawing.ts';
import { TEMPLATES, applyTemplate, newPlan } from '../src/core/plan.ts';
import { workOut } from '../src/core/cutlist.ts';

const area = (t) => t.w * t.h * (t.shape === 'rect' ? 1 : 0.5);
const cell = (kind, fabrics) => ({ kind, fabrics, turn: 0 });

test('each fabric covers the share of the cell its unit gives it', () => {
  // Nine-patch: 5 of 9 and 4 of 9. A goose is half its rectangle, so geese and sky are equal.
  for (const [c, want] of [
    [cell('square', ['a']), { a: 1 }],
    [cell('triangles', ['a', 'b']), { a: 0.5, b: 0.5 }],
    [cell('four', ['a', 'b']), { a: 0.5, b: 0.5 }],
    [cell('nine', ['a', 'b']), { a: 5 / 9, b: 4 / 9 }],
    [cell('geese', ['a', 'b']), { a: 0.5, b: 0.5 }],
    [cell('rails', ['a', 'b', 'a', 'c']), { a: 0.5, b: 0.25, c: 0.25 }],
  ]) {
    const { base, tiles } = cellTiles(c);
    const share = { [base]: 1 };
    for (const t of tiles) {
      share[base] -= area(t);
      share[t.fabric] = (share[t.fabric] ?? 0) + area(t);
    }
    for (const [f, n] of Object.entries(want))
      assert.ok(Math.abs(share[f] - n) < 1e-9, `${c.kind} ${f} ${share[f]}`);
    for (const t of tiles)
      assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= 1 + 1e-9 && t.y + t.h <= 1 + 1e-9);
  }
});

test('a quilt is drawn whole while it is small enough, else a true corner of it', () => {
  const block = (id) => applyTemplate(newPlan('in', 'p', 'P', 0), id).block;
  assert.deepEqual(cornerOf(block('pinwheel'), 5, 6), { across: 5, down: 6 });
  for (const t of TEMPLATES)
    for (const [a, d] of [
      [5, 6],
      [12, 14],
      [30, 30],
      [30, 1],
      [1, 30],
    ]) {
      const c = cornerOf(block(t.id), a, d);
      assert.ok(c.across >= 1 && c.across <= a && c.down >= 1 && c.down <= d, t.id);
      assert.ok(c.across * c.down * viewsOf(block(t.id)) <= MOST_VIEWS, `${t.id} ${a} x ${d}`);
    }
  // 30 x 30 pinwheels: 18 views each, so 83 blocks fit; the corner keeps the shape of the quilt.
  const c = cornerOf(block('pinwheel'), 30, 30);
  assert.equal(viewsOf(block('pinwheel')), 18);
  assert.ok(Math.abs(c.across - c.down) <= 1 && c.across * c.down >= 72);
});

test('the strip picture is to scale and leaves the end empty', () => {
  // Six squares of 110 on 672 leave 12.
  const [line] = workOut(newPlan('in', 'p', 'P', 0)).fabrics[0].lines;
  const m = stripMarks(line, 672);
  assert.equal(m.pieces.length, 6);
  assert.ok(Math.abs(m.pieces[0] - 110 / 672) < 1e-9 && Math.abs(m.rest - 12 / 672) < 1e-9);
  // A strip that stays long is one piece.
  assert.deepEqual(stripMarks({ ...line, each: null }, 672), { pieces: [1], rest: 0 });
});
