import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORIES, UNIT_IDS, categoryOf, isUnitId, unit } from '../src/units.ts';

test('every unit id belongs to exactly one category, and every category unit is listed', () => {
  const seen = new Set();
  for (const c of CATEGORIES) for (const u of c.units) {
    assert.ok(!seen.has(u.id), `duplicate ${u.id}`);
    seen.add(u.id);
    assert.equal(categoryOf(u.id), c.id);
  }
  assert.deepEqual([...seen].sort(), [...UNIT_IDS].sort());
});

test('default pairs are two different units of their own category', () => {
  for (const c of CATEGORIES) {
    const [a, b] = c.defaultPair;
    assert.notEqual(a, b, c.id);
    assert.equal(categoryOf(a), c.id);
    assert.equal(categoryOf(b), c.id);
  }
});

test('only temperature takes negative values', () => {
  assert.deepEqual(CATEGORIES.filter((c) => c.signed).map((c) => c.id), ['temperature']);
});

test('factors are positive and finite', () => {
  for (const id of UNIT_IDS) {
    const r = unit(id).rule;
    const n = r.kind === 'linear' ? r.factor : r.kind === 'affine' ? r.scale : r.k;
    assert.ok(Number.isFinite(n) && n > 0, id);
    assert.ok(unit(id).symbol.length > 0, id);
  }
  assert.equal(isUnitId('parsec'), false);
  assert.throws(() => unit('parsec'));
});
