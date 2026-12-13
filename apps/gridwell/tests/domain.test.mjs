import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CLUE_TARGET, DIFFICULTIES, PEERS, addElapsed, bestTime, countSolutions, dailySeed, digitCounts, erase, formatTime,
  generatePuzzle, isValidGrid, newGame, placeDigit, recordFor, restoreGame, solve, toggleNote, undo, wrongCells,
} from '../src/domain.ts';

const empties = (g) => g.givens.flatMap((v, i) => (v === 0 ? [i] : []));

test('every cell has 20 peers', () => {
  assert.ok(PEERS.every((p) => p.length === 20));
});

for (const difficulty of DIFFICULTIES) {
  test(`${difficulty} puzzles have exactly one solution and consistent givens`, () => {
    for (const seed of ['a', 'b', 'c']) {
      const p = generatePuzzle(seed, difficulty);
      assert.ok(isValidGrid(p.solution) && p.solution.every((v) => v > 0));
      assert.equal(countSolutions(p.givens, 2), 1);
      assert.deepEqual(solve(p.givens), p.solution);
      assert.ok(p.givens.every((v, i) => v === 0 || v === p.solution[i]));
      const clues = p.givens.filter((v) => v > 0).length;
      assert.ok(clues >= CLUE_TARGET[difficulty] && clues <= CLUE_TARGET[difficulty] + 8, `${difficulty} clues ${clues}`);
    }
  });
}

test('the same seed always builds the same puzzle; the daily seed is date-based', () => {
  assert.deepEqual(generatePuzzle('x', 'medium'), generatePuzzle('x', 'medium'));
  assert.notDeepEqual(generatePuzzle('x', 'medium').givens, generatePuzzle('y', 'medium').givens);
  assert.equal(dailySeed('2026-12-13'), 'daily-2026-12-13');
  assert.throws(() => dailySeed('13/12/2026'));
  assert.throws(() => generatePuzzle('x', 'insane'));
});

test('wrong digits count mistakes; right digits clear peer notes; givens cannot change', () => {
  let g = newGame(generatePuzzle('moves', 'easy'));
  const [cell] = empties(g);
  const right = g.solution[cell];
  const wrong = right === 9 ? 1 : right + 1;
  const peer = PEERS[cell].find((p) => g.givens[p] === 0);
  g = toggleNote(g, peer, right);
  assert.ok(g.notes[peer] & (1 << right));
  g = placeDigit(g, cell, wrong);
  assert.equal(g.mistakes, 1);
  assert.ok(wrongCells(g).has(cell));
  g = placeDigit(g, cell, right);
  assert.equal(g.mistakes, 1);
  assert.equal(g.notes[peer] & (1 << right), 0);
  const given = g.givens.findIndex((v) => v > 0);
  assert.equal(placeDigit(g, given, 5), g);
  assert.equal(erase(g, given), g);
  assert.throws(() => placeDigit(g, 81, 1));
  assert.throws(() => placeDigit(g, cell, 0));
});

test('undo restores the previous board, notes and history', () => {
  const start = newGame(generatePuzzle('undo', 'easy'));
  const [a] = empties(start);
  const one = toggleNote(start, a, 3);
  const two = placeDigit(one, a, start.solution[a]);
  const back = undo(two);
  assert.deepEqual(back.values, one.values);
  assert.deepEqual(back.notes, one.notes);
  assert.deepEqual(undo(back).values, start.values);
  assert.equal(undo(start), start);
});

test('solving the last cell completes the game and freezes it', () => {
  let g = newGame(generatePuzzle('finish', 'easy'));
  for (const i of empties(g)) g = placeDigit(g, i, g.solution[i], '2026-12-13T10:00:00.000Z');
  assert.equal(g.completedAt, '2026-12-13T10:00:00.000Z');
  assert.ok(digitCounts(g).slice(1).every((n) => n === 9));
  assert.equal(addElapsed(g, 5000), g);
  assert.equal(undo(g), g);
  assert.deepEqual(recordFor(g), { seed: 'finish', difficulty: 'easy', elapsedMs: 0, mistakes: 0, completedAt: g.completedAt });
});

test('restoreGame accepts a round-tripped game and rejects tampering', () => {
  const g = addElapsed(newGame(generatePuzzle('store', 'medium')), 61_500);
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(g))), g);
  assert.equal(restoreGame(null), null);
  assert.equal(restoreGame({ ...g, schema: 2 }), null);
  assert.equal(restoreGame({ ...g, solution: g.solution.map(() => 1) }), null);
  const givenIndex = g.givens.findIndex((v) => v > 0);
  const tampered = [...g.values];
  tampered[givenIndex] = 0;
  assert.equal(restoreGame({ ...g, values: tampered }), null);
  assert.equal(restoreGame({ ...g, elapsedMs: -1 }), null);
});

test('timer formatting and best times', () => {
  assert.equal(formatTime(61_500), '1:01');
  assert.equal(formatTime(3_723_000), '1:02:03');
  const records = [
    { seed: 'a', difficulty: 'easy', elapsedMs: 300_000, mistakes: 0, completedAt: '2026-12-13T00:00:00Z' },
    { seed: 'b', difficulty: 'easy', elapsedMs: 200_000, mistakes: 1, completedAt: '2026-12-13T00:00:00Z' },
  ];
  assert.equal(bestTime(records, 'easy'), 200_000);
  assert.equal(bestTime(records, 'hard'), null);
});

test('digitCounts can include wrong entries so hidden mistakes stay hidden', async () => {
  const { digitCounts, generatePuzzle, newGame, placeDigit } = await import('../src/domain.ts');
  let g = newGame(generatePuzzle('counts', 'easy'));
  const i = g.givens.findIndex((v) => v === 0);
  const wrongDigit = g.solution[i] === 9 ? 1 : g.solution[i] + 1;
  g = placeDigit(g, i, wrongDigit, '2026-12-13T00:00:00.000Z');
  assert.equal(digitCounts(g, false)[wrongDigit], digitCounts(g)[wrongDigit] + 1);
});
