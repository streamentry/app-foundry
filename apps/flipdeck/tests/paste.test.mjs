import test from 'node:test';
import assert from 'node:assert/strict';
import { frontKey, dropExisting } from '../src/paste.ts';

const card = (id, front, back = 'x') => ({ id, front, back, due: '2026-12-14', interval: 0, ease: 2.5, reps: 0, lapses: 0, seen: false });
const deck = (...fronts) => ({ id: 'd', name: 'D', cards: fronts.map((f, i) => card(`c${i}`, f)) });

test('frontKey trims, collapses whitespace, lower-cases', () => {
  assert.equal(frontKey('  La   Biblioteca '), 'la biblioteca');
});

test('frontKey treats composed and decomposed Unicode as equal', () => {
  const composed = 'École';
  const decomposed = 'École';
  assert.equal(frontKey(composed), frontKey(decomposed));
});

test('dropExisting drops fronts already in the deck and in-paste repeats', () => {
  const pairs = Object.freeze([
    Object.freeze(['Hola', 'hi']),
    Object.freeze(['adiós', 'bye']),
    Object.freeze(['adiós ', 'goodbye']),
    Object.freeze(['gracias', 'thanks']),
  ]);
  const result = dropExisting(pairs, deck('hola'));
  assert.deepEqual(result, { pairs: [['adiós', 'bye'], ['gracias', 'thanks']], duplicates: 2 });
});

test('undefined deck still removes in-paste duplicates, first one wins', () => {
  const pairs = Object.freeze([
    Object.freeze(['a', '1']),
    Object.freeze(['B', '2']),
    Object.freeze([' b ', '3']),
  ]);
  assert.deepEqual(dropExisting(pairs, undefined), { pairs: [['a', '1'], ['B', '2']], duplicates: 1 });
});

test('empty input gives no pairs and no duplicates', () => {
  assert.deepEqual(dropExisting([], deck('hola')), { pairs: [], duplicates: 0 });
  assert.deepEqual(dropExisting([], undefined), { pairs: [], duplicates: 0 });
});

test('returned pairs are new arrays and inputs are not mutated', () => {
  const input = Object.freeze([Object.freeze(['gracias', 'thanks'])]);
  const { pairs } = dropExisting(input, undefined);
  assert.notEqual(pairs[0], input[0]);
  assert.deepEqual(input[0], ['gracias', 'thanks']);
});
