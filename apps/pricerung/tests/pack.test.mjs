import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UNITS } from '../src/domain/units.ts';
import { parsePack, packTotal, describePack, packText, parseAmount, hasTwoReadings, withUnit, amountError } from '../src/domain/pack.ts';

const ok = (text, dim) => { const r = parsePack(text, dim); assert.ok(r.ok, `${text}: ${r.ok ? '' : r.error}`); return r.pack; };
const bad = (text, dim) => { const r = parsePack(text, dim); assert.equal(r.ok, false, `${text} should be refused`); return r.error; };

test('reads packs the way invoices print them', () => {
  assert.deepEqual(ok('6/5 lb', 'weight'), { count: 6, size: 5, unit: 'lb' });
  for (const t of ['6x5lb', '6 X 5 LB', '6×5 lbs', '6 * 5 lb.', ' 6 / 5  lb ']) assert.deepEqual(ok(t, 'weight'), { count: 6, size: 5, unit: 'lb' }, t);
  assert.deepEqual(ok('40 lb', 'weight'), { count: 1, size: 40, unit: 'lb' });
  assert.deepEqual(ok('40#', 'weight'), { count: 1, size: 40, unit: 'lb' });
  assert.deepEqual(ok('4/1 gal', 'volume'), { count: 4, size: 1, unit: 'gal' });
  assert.deepEqual(ok('9/.5 gal', 'volume'), { count: 9, size: 0.5, unit: 'gal' });
  assert.deepEqual(ok('15 dz', 'count'), { count: 1, size: 15, unit: 'dozen' });
  assert.deepEqual(ok('24 ct', 'count'), { count: 1, size: 24, unit: 'each' });
  assert.deepEqual(ok('4/6/12 oz', 'weight'), { count: 24, size: 12, unit: 'oz' });
});

test('a bare number is a count only for counted items', () => {
  assert.deepEqual(ok('24', 'count'), { count: 1, size: 24, unit: 'each' });
  assert.deepEqual(ok('6/24', 'count'), { count: 6, size: 24, unit: 'each' });
  assert.equal(bad('40', 'weight'), 'unit');
});

test('oz means fluid ounces for liquids and weight otherwise', () => {
  assert.equal(ok('12/32 oz', 'volume').unit, 'floz');
  assert.equal(ok('12/32 oz', 'weight').unit, 'oz');
  assert.equal(ok('12/32 fl oz', 'volume').unit, 'floz');
});

test('a decimal comma is a decimal; a mark before three digits is refused when it could be thousands', () => {
  assert.equal(ok('6/2,5 kg', 'weight').size, 2.5);
  assert.equal(ok('1.125 kg', 'weight').size, 1.125);
  for (const t of ['1,000 g', '1,250 kg', '1.000 g', '6/1,000 g', '1.250 g', '6/1.500 g']) assert.equal(bad(t, 'weight'), 'separator', t);
  assert.equal(ok('0,125 kg', 'weight').size, 0.125);
});

test('refuses text with two readings instead of guessing', () => {
  assert.equal(bad('1/2 gal', 'volume'), 'fraction');
  assert.equal(bad('9/1/2 gal', 'volume'), 'fraction');
  assert.equal(bad('4/3/4 lb', 'weight'), 'fraction');
  assert.equal(bad('1/4 lb', 'weight'), 'fraction');
  for (const t of ['3/8 lb', '5/8 lb', '7/8 lb', '3/16 lb', '12/5/8 lb']) assert.equal(bad(t, 'weight'), 'fraction', t);
  assert.deepEqual(ok('6/8 oz', 'weight'), { count: 6, size: 8, unit: 'oz' });
  assert.deepEqual(ok('4/5 lb', 'weight'), { count: 4, size: 5, unit: 'lb' });
  assert.deepEqual(ok('9 x 1 x 2 gal', 'volume'), { count: 9, size: 2, unit: 'gal' });
});

test('refuses can numbers, wrong kinds, zero and junk', () => {
  assert.equal(bad('6/#10', 'weight'), 'can');
  assert.equal(bad('6/#10 cans', 'weight'), 'can');
  assert.equal(bad('4/1 gal', 'weight'), 'kind');
  assert.equal(bad('10 lb', 'count'), 'kind');
  assert.equal(bad('0/5 lb', 'weight'), 'number');
  assert.equal(bad('2.5/5 lb', 'weight'), 'number');
  assert.equal(bad('', 'weight'), 'empty');
  assert.equal(bad('box', 'weight'), 'format');
  assert.equal(bad('6/5 stone', 'weight'), 'unit');
  assert.equal(bad('-6/5 lb', 'weight'), 'format');
  assert.equal(bad('9999999/9999999 lb', 'weight'), 'number');
});

test('total and echo', () => {
  assert.equal(packTotal({ count: 6, size: 5, unit: 'lb' }, 'lb'), 30);
  assert.ok(Math.abs(packTotal({ count: 6, size: 5, unit: 'lb' }, 'kg') - 13.6077711) < 1e-9);
  assert.equal(describePack({ count: 6, size: 5, unit: 'lb' }), '6 × 5 lb');
  assert.equal(describePack({ count: 1, size: 40, unit: 'lb' }), '40 lb');
});

test('amounts and unit chips', () => {
  for (const [t, want] of [['12', 12], ['2.5', 2.5], ['2,5', 2.5], ['.5', 0.5], ['1,000', null], ['', null], ['0', null], ['-1', null], ['1e3', null], ['x', null]]) assert.equal(parseAmount(t, 'lb'), want, t);
  assert.equal(bad('2.500 ml', 'volume'), 'separator');
  assert.equal(parseAmount('1135623.535', 'ml'), 1135623.535, 'a converted need can be shown and kept');
  assert.equal(hasTwoReadings('1,000'), true);
  assert.equal(hasTwoReadings('1,00'), false);
  assert.equal(withUnit('6/5', 'lb'), '6/5 lb');
  assert.equal(withUnit('6/5 lb', 'kg'), '6/5 kg');
  assert.equal(withUnit('12/32 fl oz', 'gal'), '12/32 gal');
  assert.equal(withUnit('40#', 'kg'), '40 kg');
  assert.deepEqual(ok(withUnit('4/32', 'floz'), 'volume'), { count: 4, size: 32, unit: 'floz' });
  assert.deepEqual(ok(withUnit('15', 'dozen'), 'count'), { count: 1, size: 15, unit: 'dozen' });
});

test('reopening a saved pack never changes it', () => {
  for (const pack of [{ count: 160, size: 0.0625, unit: 'lb' }, { count: 1, size: 13.625, unit: 'lb' }, { count: 6, size: 1000, unit: 'g' }, { count: 1, size: 1.0005, unit: 'kg' }]) {
    assert.deepEqual(ok(packText(pack), UNITS[pack.unit].dim), pack);
  }
});

test('an amount in small or counted units is refused when it could be thousands', () => {
  for (const [t, u] of [['2.500', 'g'], ['1.500', 'ml'], ['1.250', 'each'], ['1.250', 'dozen'], ['1.1250', 'g'], ['1,000', 'lb']]) {
    assert.equal(parseAmount(t, u), null, `${t} ${u}`);
    assert.equal(amountError(t, u), 'separator', `${t} ${u}`);
  }
  assert.equal(parseAmount('1.125', 'kg'), 1.125);
  assert.equal(parseAmount('0.125', 'g'), 0.125);
  assert.deepEqual(['', '12', 'x'].map((t) => amountError(t, 'g')), [null, null, 'number']);
  assert.equal(bad('1.250 ct', 'count'), 'separator');
  assert.equal(bad('1.1250 g', 'weight'), 'separator', 'or it could not be reopened');
});
