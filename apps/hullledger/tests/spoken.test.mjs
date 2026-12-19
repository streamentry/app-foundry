import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spokenDate, spokenText } from '../src/domain/spoken.ts';

test('spokenDate reads a valid ISO key as words', () => {
  assert.equal(spokenDate('2027-12-04'), '4 December 2027');
  assert.equal(spokenDate('2026-03-05'), '5 March 2026');
});

test('spokenDate returns invalid input unchanged', () => {
  assert.equal(spokenDate('2026-13-01'), '2026-13-01');
  assert.equal(spokenDate('2026-00-10'), '2026-00-10');
  assert.equal(spokenDate('2026-01-32'), '2026-01-32');
  assert.equal(spokenDate('soon'), 'soon');
  assert.equal(spokenDate(''), '');
});

test('spokenText rewrites dates and hours in a sentence', () => {
  assert.equal(spokenText('Due 2027-12-04 · at 1,334.5 h'), 'Due 4 December 2027 · at 1,334.5 engine hours');
  assert.equal(spokenText('12.0 h left'), '12.0 engine hours left');
  assert.equal(spokenText('—'), '—');
});

test('spokenText handles two dates in one text', () => {
  assert.equal(spokenText('From 2026-03-05 to 2026-04-10'), 'From 5 March 2026 to 10 April 2026');
});

test('spokenText leaves text without dates or hours unchanged', () => {
  assert.equal(spokenText('Meter was reset'), 'Meter was reset');
  assert.equal(spokenText('Nothing due soon.'), 'Nothing due soon.');
});

test('spokenText does not change words that merely contain h', () => {
  assert.equal(spokenText('wash h'), 'wash h');
  assert.equal(spokenText('with hash'), 'with hash');
  assert.equal(spokenText('12 hours'), '12 hours');
});
