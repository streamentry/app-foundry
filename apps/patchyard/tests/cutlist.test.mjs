import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workOut } from '../src/core/cutlist.ts';
import { newPlan, applyTemplate } from '../src/core/plan.ts';

const IN = 16;
/** A throw quilt with nothing added, so each number below can be worked by hand. Binding is off unless a test sets it. */
const plan = (over = {}) => ({
  ...newPlan('in', 'p', 'Test', 0),
  spare: 0,
  binding: { width: 0, fabric: 'a' },
  ...over,
});
const cuts = (r, id) => r.fabrics.find((f) => f.fabric.id === id);
const brief = (l) => [l.strips, l.stripWidth, l.each, l.pieces];

test('pinwheel throw: 30 blocks, 120 triangle units, 60 squares of each fabric', () => {
  // 60 x 72 in, 12 in block of four 6 in units: 5 x 6 = 30 blocks, 120 units, two per pair of squares = 60 squares.
  // Cut 6 7/8 in; 6 fit across 42 in; 10 strips. 10 x 6 7/8 = 68 3/4 in = 1.91 yd -> 2 yd.
  const r = workOut(plan());
  assert.deepEqual([r.grid.across, r.grid.down], [5, 6]);
  for (const id of ['a', 'b']) {
    const f = cuts(r, id);
    assert.deepEqual(f.lines.map(brief), [[10, 110, 110, 60]]);
    assert.equal(f.lines[0].perStrip, 6);
    assert.equal(f.lines[0].trimTo, 104); // 6 1/2 in with seams
    assert.equal(f.length, 1100);
    assert.equal(f.buy, 2 * 576);
    assert.equal(f.pieces, 60);
  }
});

test('an odd number of triangle units still needs a whole pair of squares', () => {
  // 1 x 1 grid of a 3 x 3 star: 4 triangle units -> 2 squares each. Make it 3 units by replacing one.
  const star = applyTemplate(plan({ size: { kind: 'grid', across: 1, down: 1 } }), 'star');
  const cells = star.block.cells.map((c, i) =>
    i === 1 ? { kind: 'square', fabrics: ['b'], turn: 0 } : c,
  );
  const f = cuts(workOut({ ...star, block: { ...star.block, cells } }), 'a');
  assert.equal(f.lines.find((l) => l.uses.includes('triangles')).pieces, 2);
});

test('binding: perimeter plus 10 in, joined on the diagonal', () => {
  // 2 x (60 + 72) = 264, + 10 = 274 in. Six 42 in strips joined lose 5 x 2 1/2 in: 239 1/2. Seven: 294 - 15 = 279.
  const r = workOut(plan({ binding: { width: 40, fabric: 'a' } }));
  const f = cuts(r, 'a');
  assert.deepEqual(brief(f.lines.find((l) => l.uses.includes('binding'))), [7, 40, null, 1]);
  // 68 3/4 + 17 1/2 = 86 1/4 in = 2.396 yd -> 2 1/2 yd.
  assert.equal(f.length, 86 * IN + 4);
  assert.equal(f.buy, 2.5 * 576);
});

test('the 10 in for corners and the closing join can need one more binding strip', () => {
  // 2 x 3 blocks of 12 in: perimeter 120 in. Three strips joined give 126 - 5 = 121 in, enough for 120 but not for 130.
  const r = workOut(
    plan({ size: { kind: 'grid', across: 2, down: 3 }, binding: { width: 40, fabric: 'a' } }),
  );
  assert.equal(cuts(r, 'a').lines.find((l) => l.uses.includes('binding')).strips, 4);
});

test('four-patch from strip sets, next to plain squares', () => {
  // Per 12 in block: two 6 in four-patches and two 6 in squares of b. 30 blocks: 60 four-patches, 60 squares.
  // Patches 3 in, cut 3 1/2 in. 120 segments, 12 per set -> 10 sets, one strip of each fabric in a set.
  // Squares 6 1/2 in, 6 per strip -> 10 strips.
  const r = workOut(applyTemplate(plan(), 'four'));
  assert.deepEqual(
    r.sets.map((s) => [s.kind, s.sets, s.segments, s.segment]),
    [['four', 10, 120, 56]],
  );
  assert.deepEqual(cuts(r, 'a').lines.map(brief), [[10, 56, null, 120]]);
  assert.deepEqual(cuts(r, 'b').lines.map(brief), [
    [10, 104, 104, 60],
    [10, 56, null, 120],
  ]);
});

test('backing: 4 in extra on every side, panels the way that needs less', () => {
  // 68 x 80 in. Panels along the length: 2 x 80 = 160 in. Panels across: 2 x 68 = 136 in = 3.78 yd -> 3 7/8 yd.
  const { backing } = workOut(plan());
  assert.deepEqual(backing, {
    width: 68 * IN,
    height: 80 * IN,
    panels: 2,
    panelLength: 68 * IN,
    buy: 31 * 72,
  });
});

test('a small quilt needs one backing panel', () => {
  // 24 x 24 in quilt -> 32 x 32 in, one panel of 32 in = 0.89 yd -> 1 yd.
  const { backing } = workOut(plan({ size: { kind: 'grid', across: 2, down: 2 } }));
  assert.deepEqual([backing.panels, backing.panelLength, backing.buy], [1, 32 * IN, 576]);
});

test('nine-patch from strip sets', () => {
  // One 9 in nine-patch per block, 30 blocks by grid. Patches 3 in, cut 3 1/2 in; 12 segments across 42 in.
  // A-B-A segments: 60 -> 5 sets. B-A-B segments: 30 -> 3 sets.
  // A strips 2 x 5 + 3 = 13; B strips 5 + 2 x 3 = 11.
  const p = applyTemplate(plan({ size: { kind: 'grid', across: 5, down: 6 } }), 'nine');
  const r = workOut({ ...p, block: { ...p.block, size: 9 * IN } });
  assert.deepEqual(cuts(r, 'a').lines.map(brief), [[13, 56, null, 150]]);
  assert.deepEqual(cuts(r, 'b').lines.map(brief), [[11, 56, null, 120]]);
  assert.deepEqual(
    r.sets.map((s) => [s.kind, s.fabrics, s.sets, s.segments, s.segment]),
    [
      ['nine', ['a', 'b', 'a'], 5, 60, 56],
      ['nine', ['b', 'a', 'b'], 3, 30, 56],
    ],
  );
});

test('sashing and border strips', () => {
  // The 61 x 72 in quilt from layout.test: 5 x 6 blocks of 9 in, 2 in sashing, 4 in border, all from fabric c.
  const base = applyTemplate(plan({ size: { kind: 'target', width: 960, height: 1152 } }), 'nine');
  const p = {
    ...base,
    block: { ...base.block, size: 9 * IN },
    sash: { width: 2 * IN, fabric: 'c' },
    border: { width: 4 * IN, fabric: 'c' },
    fabrics: [...base.fabrics, { id: 'c', name: 'C', swatch: 'moss' }].filter(
      (f, i, all) => all.findIndex((o) => o.id === f.id) === i,
    ),
  };
  const lines = cuts(workOut(p), 'c').lines;
  // Border: sides 2 x (64 + 1/2), top and bottom 2 x (61 + 1/2) = 252 in -> 7 strips of 4 1/2 in.
  assert.deepEqual(brief(lines.find((l) => l.uses.includes('border'))), [7, 72, null, 4]);
  // Between blocks in a row: 4 x 6 = 24 pieces 2 1/2 x 9 1/2 in, 4 per strip -> 6 strips.
  assert.deepEqual(brief(lines.find((l) => l.uses.includes('sash'))), [6, 40, 152, 24]);
  // Between rows: 5 pieces of 53 1/2 in = 267 1/2 in -> 7 strips of 2 1/2 in.
  assert.deepEqual(brief(lines.find((l) => l.uses.includes('rows'))), [7, 40, null, 5]);
});

test('flying geese four at a time', () => {
  // 12 in block of four 6 in cells, two 6 x 3 in geese in each: 30 x 8 = 240 geese = 60 sets.
  // 60 squares of 7 1/4 in, 5 per strip -> 12 strips. 240 squares of 3 7/8 in, 10 per strip -> 24 strips.
  const r = workOut(applyTemplate(plan(), 'geese'));
  assert.deepEqual(cuts(r, 'a').lines.map(brief), [[12, 116, 116, 60]]);
  assert.deepEqual(cuts(r, 'b').lines.map(brief), [[24, 62, 62, 240]]);
  assert.equal(cuts(r, 'b').buy, 21 * 72); // 93 in = 2.58 yd -> 2 5/8 yd
});

test('rail fence: one strip of each rail per set', () => {
  // 120 units of 6 in, three 2 in rails cut 2 1/2 in; segments 6 1/2 in, 6 per set -> 20 sets.
  const r = workOut(applyTemplate(plan(), 'rails'));
  for (const f of r.fabrics) assert.deepEqual(f.lines.map(brief), [[20, 40, null, 120]]);
  assert.deepEqual(
    r.sets.map((s) => [s.kind, s.sets, s.segments, s.segment]),
    [['rails', 20, 120, 104]],
  );
});

test('equal squares for different units share strips', () => {
  // Two cells per side, all 6 in: three plain squares and one more plain square are one line, 4 x 30 = 120 squares.
  // 6 1/2 in, 6 per strip -> 20 strips.
  const p = plan();
  const cells = p.block.cells.map(() => ({ kind: 'square', fabrics: ['a'], turn: 0 }));
  const r = workOut({ ...p, block: { ...p.block, cells } });
  assert.deepEqual(
    r.fabrics.map((f) => f.lines.map(brief)),
    [[[20, 104, 104, 120]]],
  );
});

test('metric plan: every number is metric from the start', () => {
  // 120 x 150 cm, 30 cm pinwheel: 4 x 5 = 20 blocks, 80 units, 40 squares of 17.6 cm, 6 across 106 cm -> 7 strips.
  // 7 x 17.6 = 123.2 cm -> 1.3 m.
  const p = {
    ...newPlan('cm', 'p', 'Test', 0),
    spare: 0,
    binding: { width: 65, fabric: 'a' },
    size: { kind: 'target', width: 1200, height: 1500 },
  };
  const r = workOut(p);
  assert.deepEqual(cuts(r, 'b').lines.map(brief), [[7, 176, 176, 40]]);
  assert.equal(cuts(r, 'b').buy, 1300);
  // Binding: 540 + 25 = 565 cm. Six strips: 636 - 5 x 6.5 = 603.5 cm.
  assert.equal(cuts(r, 'a').lines.find((l) => l.uses.includes('binding')).strips, 6);
  // Backing 140 x 170 cm: across, 2 panels of 140 cm = 2.8 m.
  assert.deepEqual([r.backing.panels, r.backing.panelLength, r.backing.buy], [2, 1400, 2800]);
});

test('spare cloth is added before rounding to the shop step', () => {
  // 68 3/4 in + 5% = 72.19 in, just over 2 yd (72 in), so 2 1/8 yd.
  const f = cuts(workOut(plan({ spare: 5 })), 'a');
  assert.equal(f.length, 1100);
  assert.equal(f.buy, 17 * 72);
});

test('widest strips come first, and every key is unique', () => {
  const p = applyTemplate(
    plan({
      binding: { width: 40, fabric: 'a' },
      border: { width: 64, fabric: 'a' },
      sash: { width: 16, fabric: 'a' },
    }),
    'star',
  );
  const lines = workOut(p).fabrics.flatMap((f) => f.lines);
  for (const f of workOut(p).fabrics)
    assert.deepEqual(
      f.lines.map((l) => l.stripWidth),
      f.lines.map((l) => l.stripWidth).toSorted((x, y) => y - x),
    );
  assert.equal(new Set(lines.map((l) => l.key)).size, lines.length);
});

test('every strip holds what the list says, for many plans', () => {
  for (const system of ['in', 'cm'])
    for (const id of ['plain', 'pinwheel', 'four', 'nine', 'geese', 'rails', 'star'])
      for (const oversize of [false, true]) {
        const p = applyTemplate({ ...newPlan(system, 'p', 'T', 0), oversize }, id);
        const r = workOut(p);
        for (const f of r.fabrics) {
          for (const l of f.lines) {
            for (const n of [l.strips, l.stripWidth, l.pieces])
              assert.ok(Number.isSafeInteger(n) && n > 0, `${system} ${id}`);
            if (l.each !== null) {
              assert.ok(l.perStrip * l.each <= p.usable);
              assert.ok(
                l.strips * l.perStrip >= l.pieces && (l.strips - 1) * l.perStrip < l.pieces,
              );
            }
          }
          assert.ok(f.buy >= f.length);
        }
      }
});
