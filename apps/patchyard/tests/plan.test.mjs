import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_FABRICS,
  SWATCHES,
  TEMPLATES,
  addFabric,
  applyTemplate,
  freeName,
  newPlan,
  parsePlan,
  problemOf,
  removeFabric,
  setPer,
  switchSystem,
} from '../src/core/plan.ts';

const plan = () => newPlan('in', 'p1', 'Porch quilt', 1000);

test('a new plan is complete: a throw quilt of pinwheels in two fabrics', () => {
  const p = plan();
  assert.deepEqual(p.size, { kind: 'target', width: 960, height: 1152 });
  assert.equal(p.block.size, 192);
  assert.deepEqual(
    p.fabrics.map((f) => f.id),
    ['a', 'b'],
  );
  assert.equal(problemOf(p), null);
  assert.equal(problemOf(newPlan('cm', 'p2', 'M', 0)), null);
});

test('every starting block works in both systems and brings the fabrics it needs', () => {
  for (const system of ['in', 'cm'])
    for (const t of TEMPLATES) {
      const p = applyTemplate(newPlan(system, 'p', 'T', 0), t.id);
      assert.equal(problemOf(p), null, `${system} ${t.id}`);
      assert.equal(p.block.cells.length, p.block.per ** 2);
      const known = new Set(p.fabrics.map((f) => f.id));
      assert.ok(p.block.cells.every((c) => c.fabrics.every((id) => known.has(id))));
      assert.deepEqual(parsePlan(JSON.parse(JSON.stringify(p))), p);
    }
});

test('a starting block keeps the chosen size when it splits evenly, else moves to the nearest that does', () => {
  const p = plan();
  assert.equal(applyTemplate(p, 'nine').block.size, 192); // 12 in: 4 in patches
  const ten = { ...p, block: { ...p.block, size: 160 } };
  assert.equal(applyTemplate(ten, 'nine').block.size, 168); // 9 in is 1 in away, 10 1/2 in is 1/2 in away
});

test('a block that does not split evenly is a problem with a way out', () => {
  const nine = applyTemplate(plan(), 'nine');
  assert.deepEqual(problemOf({ ...nine, block: { ...nine.block, size: 160 } }), {
    kind: 'uneven',
    sizes: [144, 168],
  });
});

test('more than 30 blocks either way is refused', () => {
  const p = plan();
  assert.deepEqual(
    problemOf({
      ...p,
      size: { kind: 'target', width: 1920, height: 960 },
      block: { ...p.block, size: 48 },
    }),
    { kind: 'tooMany' },
  );
});

test('fabrics: ids are not reused, swatches differ, and there is a limit', () => {
  let p = plan();
  while (p.fabrics.length < MAX_FABRICS) p = addFabric(p);
  assert.equal(addFabric(p), p);
  assert.equal(new Set(p.fabrics.map((f) => f.swatch)).size, MAX_FABRICS);
  assert.ok(SWATCHES.length >= MAX_FABRICS);
  const ids = new Set(p.fabrics.map((f) => f.id));
  assert.equal(ids.size, MAX_FABRICS);
});

test('the id of a removed fabric is never given to another one', () => {
  let p = plan();
  const seen = new Set(p.fabrics.map((f) => f.id));
  for (let i = 0; i < 40; i++) {
    p = addFabric(p);
    const id = p.fabrics.at(-1).id;
    assert.ok(!seen.has(id), id);
    seen.add(id);
    // It must hold across a restart too.
    p = removeFabric(parsePlan(JSON.parse(JSON.stringify(p))), id);
  }
});

test('a plan whose next fabric id is already in use is refused', () => {
  const good = JSON.parse(JSON.stringify(addFabric(plan())));
  assert.throws(() => parsePlan({ ...good, nextFabric: 2 }), RangeError);
});

test('removing a fabric gives its places to another one, and the last fabric stays', () => {
  const p = { ...plan(), sash: { width: 32, fabric: 'b' } };
  const q = removeFabric(p, 'b');
  assert.deepEqual(
    q.fabrics.map((f) => f.id),
    ['a'],
  );
  assert.ok(q.block.cells.every((c) => c.fabrics.every((id) => id === 'a')));
  assert.equal(q.sash.fabric, 'a');
  assert.equal(removeFabric(q, 'a'), q);
});

test('changing the number of cells repeats the pattern', () => {
  const p = setPer(plan(), 4);
  assert.equal(p.block.cells.length, 16);
  assert.deepEqual(p.block.cells[2], plan().block.cells[0]);
  assert.deepEqual(setPer(p, 2).block.cells, plan().block.cells);
});

test("changing the unit system starts from that system's own sizes and converts nothing", () => {
  const p = switchSystem(applyTemplate(plan(), 'geese'), 'cm');
  const fresh = newPlan('cm', 'x', 'x', 0);
  assert.deepEqual(
    [p.system, p.size, p.usable, p.seamPair, p.binding.width],
    ['cm', fresh.size, fresh.usable, fresh.seamPair, fresh.binding.width],
  );
  assert.equal(p.block.cells[0].kind, 'geese');
  assert.equal(problemOf(p), null);
});

test('a saved plan is read back only when every part is valid', () => {
  const good = JSON.parse(JSON.stringify(plan()));
  assert.deepEqual(parsePlan(good), good);
  const bad = {
    'not an object': null,
    'no id': { ...good, id: '' },
    'float size': { ...good, block: { ...good.block, size: 96.5 } },
    'size out of range': { ...good, block: { ...good.block, size: 4 } },
    'metric width in an inch plan': { ...good, usable: 1060 },
    'cell count': { ...good, block: { ...good.block, cells: good.block.cells.slice(1) } },
    'unknown unit': {
      ...good,
      block: { ...good.block, cells: good.block.cells.map((c) => ({ ...c, kind: 'hexagon' })) },
    },
    'inherited name as a unit': {
      ...good,
      block: { ...good.block, cells: good.block.cells.map((c) => ({ ...c, kind: 'toString' })) },
    },
    'too few fabrics in a unit': {
      ...good,
      block: { ...good.block, cells: good.block.cells.map((c) => ({ ...c, fabrics: ['a'] })) },
    },
    'fabric that does not exist': { ...good, binding: { width: 40, fabric: 'z' } },
    'two fabrics with one id': { ...good, fabrics: [good.fabrics[0], good.fabrics[0]] },
    'unknown swatch': {
      ...good,
      fabrics: [{ ...good.fabrics[0], swatch: 'plaid' }, good.fabrics[1]],
    },
    'uneven block': {
      ...good,
      block: { size: 160, per: 1, cells: [{ kind: 'nine', fabrics: ['a', 'b'], turn: 0 }] },
    },
    'negative sash': { ...good, sash: { width: -4, fabric: 'a' } },
    'spare that is not offered': { ...good, spare: 7 },
    'grid too large': { ...good, size: { kind: 'grid', across: 31, down: 2 } },
    'date as text': { ...good, createdAt: 'today' },
    'ticks that are not text': { ...good, cut: [1] },
    'name too long': { ...good, name: 'x'.repeat(200) },
  };
  for (const [why, value] of Object.entries(bad))
    assert.throws(() => parsePlan(value), RangeError, why);
});

test('a new plan gets the first free number', () => {
  assert.equal(freeName([]), 'Quilt 1');
  assert.equal(freeName([{ name: 'Quilt 1' }, { name: 'Porch' }, { name: 'quilt 3' }]), 'Quilt 2');
  assert.equal(freeName([{ name: 'Quilt 1' }, { name: 'Quilt 2' }]), 'Quilt 3');
});

test('unknown extra fields are dropped, not kept', () => {
  assert.deepEqual(parsePlan({ ...plan(), surprise: 1 }), plan());
});
