import assert from 'node:assert/strict';
import { test } from 'node:test';
import { repeatCells } from '../src/conflicts.ts';
import { generatePuzzle, newGame } from '../src/domain.ts';

const blank = () => new Array(81).fill(0);

test('empty board has no conflicts', () => {
  assert.deepEqual(repeatCells(blank(), blank()), new Set());
});

test('a fresh generated puzzle has no conflicts', () => {
  const g = newGame(generatePuzzle('x', 'medium'));
  assert.deepEqual(repeatCells(g.givens, g.values), new Set());
});

test('an entry repeating a given in its row is the only flagged cell', () => {
  const givens = blank();
  givens[0] = 5;
  const values = [...givens];
  values[1] = 5;
  assert.deepEqual(repeatCells(givens, values), new Set([1]));
});

test('two entries repeating each other in a box are both flagged', () => {
  const givens = blank();
  const values = blank();
  values[0] = 7;
  values[10] = 7; // row 1, column 1: same box as cell 0
  assert.deepEqual(repeatCells(givens, values), new Set([0, 10]));
});

test('a correct full solution has no conflicts', () => {
  const p = generatePuzzle('x', 'easy');
  assert.deepEqual(repeatCells(p.givens, p.solution), new Set());
});

test('givens are never flagged, even when they repeat', () => {
  const givens = blank();
  givens[0] = 4;
  givens[1] = 4;
  const values = [...givens];
  values[2] = 4; // entry repeating the givens in row 0
  const flagged = repeatCells(givens, values);
  assert.deepEqual(flagged, new Set([2]));
  assert.equal(flagged.has(0), false);
  assert.equal(flagged.has(1), false);
});
