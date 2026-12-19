import test from 'node:test';
import assert from 'node:assert/strict';
import { searchKey, filterCards } from '../src/search.ts';

const card = (id, front, back = 'x') => ({ id, front, back, due: '2026-12-14', interval: 0, ease: 2.5, reps: 0, lapses: 0, seen: false });

const cards = Object.freeze([
  Object.freeze(card('1', 'Hola', 'hello')),
  Object.freeze(card('2', 'École', 'school')),
  Object.freeze(card('3', 'gato', 'cat')),
  Object.freeze(card('4', 'Café', 'coffee')),
  Object.freeze(card('5', '図書館', 'library')),
]);

test('searchKey trims, collapses whitespace, lower-cases and strips accents', () => {
  assert.equal(searchKey('  École   Café '), 'ecole cafe');
});

test('blank query returns all cards in order as a new array', () => {
  for (const q of ['', '   ', '\t\n']) {
    const result = filterCards(cards, q);
    assert.deepEqual(result.map((c) => c.id), ['1', '2', '3', '4', '5']);
    assert.notEqual(result, cards);
  }
});

test('matches on front', () => {
  assert.deepEqual(filterCards(cards, 'gato').map((c) => c.id), ['3']);
});

test('matches on back', () => {
  assert.deepEqual(filterCards(cards, 'coffee').map((c) => c.id), ['4']);
});

test('matching is case-insensitive', () => {
  assert.deepEqual(filterCards(cards, 'HOLA').map((c) => c.id), ['1']);
  assert.deepEqual(filterCards(cards, 'Hello').map((c) => c.id), ['1']);
});

test('accent-insensitive in both directions', () => {
  assert.deepEqual(filterCards(cards, 'ecole').map((c) => c.id), ['2']);
  assert.deepEqual(filterCards(cards, 'café').map((c) => c.id), ['4']);
  assert.deepEqual(filterCards(cards, 'cafe').map((c) => c.id), ['4']);
});

test('multiple terms must all match, in any order, across front and back', () => {
  assert.deepEqual(filterCards(cards, 'hello hola').map((c) => c.id), ['1']);
  assert.deepEqual(filterCards(cards, 'hola hello').map((c) => c.id), ['1']);
  assert.deepEqual(filterCards(cards, 'hola cat'), []);
});

test('no match returns an empty array', () => {
  assert.deepEqual(filterCards(cards, 'zzz'), []);
});

test('input array is not mutated', () => {
  const before = cards.map((c) => ({ ...c }));
  filterCards(cards, 'hola');
  filterCards(cards, '');
  assert.deepEqual(cards, before);
  assert.equal(cards.length, 5);
});

test('CJK text matches a substring', () => {
  assert.deepEqual(filterCards(cards, '書').map((c) => c.id), ['5']);
  assert.deepEqual(filterCards(cards, '図書').map((c) => c.id), ['5']);
});
