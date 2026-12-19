import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL, currentPair, parseState, pressKey, selectCategory, selectUnit, setPrecision, swap } from '../src/state.ts';

test('missing state starts at 1 cm → in', () => {
  assert.deepEqual(parseState(null), { state: INITIAL, ok: true });
  assert.deepEqual(currentPair(INITIAL), { from: 'cm', to: 'in' });
});

test('saved state round-trips', () => {
  const s = setPrecision(selectUnit(pressKey(selectCategory(INITIAL, 'volume'), '2'), 'to', 'tbsp'), 10);
  assert.deepEqual(parseState(JSON.stringify(s)), { state: s, ok: true });
});

test('damaged or foreign state falls back without throwing', () => {
  assert.equal(parseState('{').ok, false);
  assert.equal(parseState('[]').ok, false);
  assert.equal(parseState('{"v":2}').ok, false);
  const r = parseState(JSON.stringify({ v: 1, category: 'parsecs', entry: '1e9', precision: 7,
    pairs: { length: { from: 'kg', to: 'lb' }, mass: { from: 'kg', to: 'kg' }, volume: { from: 'l', to: 'tsp' } } }));
  assert.equal(r.ok, true);
  assert.equal(r.state.category, 'length');
  assert.equal(r.state.entry, '1');
  assert.equal(r.state.precision, 6);
  assert.deepEqual(r.state.pairs.length, { from: 'cm', to: 'in' });
  assert.deepEqual(r.state.pairs.mass, { from: 'kg', to: 'lb' });
  assert.deepEqual(r.state.pairs.volume, { from: 'l', to: 'tsp' });
  const neg = parseState(JSON.stringify({ v: 1, category: 'mass', entry: '-5' }));
  assert.equal(neg.state.entry, '5');
});

test('sign works only where negatives make sense', () => {
  const lengthState = pressKey(INITIAL, 'sign');
  assert.equal(lengthState, INITIAL);
  const t = pressKey(selectCategory(INITIAL, 'temperature'), 'sign');
  assert.equal(t.entry, '-1');
  assert.equal(selectCategory(t, 'mass').entry, '1');
});

test('each category keeps its own pair', () => {
  const a = selectUnit(INITIAL, 'to', 'ft');
  const b = selectCategory(a, 'mass');
  assert.deepEqual(currentPair(b), { from: 'kg', to: 'lb' });
  assert.deepEqual(currentPair(selectCategory(b, 'length')), { from: 'cm', to: 'ft' });
});

test('picking the other side\'s unit swaps the pair; other categories are ignored', () => {
  assert.deepEqual(currentPair(selectUnit(INITIAL, 'from', 'in')), { from: 'in', to: 'cm' });
  assert.equal(selectUnit(INITIAL, 'from', 'cm'), INITIAL);
  assert.equal(selectUnit(INITIAL, 'to', 'kg'), INITIAL);
});

test('swap carries the result over', () => {
  const s = swap(pressKey(pressKey(INITIAL, 'clear'), '2'));
  assert.deepEqual(currentPair(s), { from: 'in', to: 'cm' });
  assert.equal(s.entry, '0.787402');
  const fuel = swap(pressKey(selectCategory(INITIAL, 'fuel'), 'clear'));
  assert.equal(fuel.entry, '0');
  assert.deepEqual(currentPair(fuel), { from: 'mpgUS', to: 'l100km' });
  const temp = swap(pressKey(pressKey(selectCategory(INITIAL, 'temperature'), 'clear'), '0'));
  assert.equal(temp.entry, '32');
});
