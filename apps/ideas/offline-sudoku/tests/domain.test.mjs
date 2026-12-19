import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CLUE_TARGET,
  DIFFICULTIES,
  PEERS,
  addElapsed,
  bestTime,
  countSolutions,
  dailySeed,
  digitCounts,
  erase,
  formatTime,
  generatePuzzle,
  hasProgress,
  hintTarget,
  isValidGrid,
  newGame,
  parseRecords,
  placeDigit,
  recordFor,
  recordStats,
  restoreGame,
  revealHint,
  solve,
  toggleNote,
  togglePause,
  undo,
  wrongCells,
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
      assert.ok(
        clues >= CLUE_TARGET[difficulty] && clues <= CLUE_TARGET[difficulty] + 8,
        `${difficulty} clues ${clues}`,
      );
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
  assert.ok(
    digitCounts(g)
      .slice(1)
      .every((n) => n === 9),
  );
  assert.equal(addElapsed(g, 5000), g);
  assert.equal(undo(g), g);
  assert.deepEqual(recordFor(g), {
    seed: 'finish',
    difficulty: 'easy',
    elapsedMs: 0,
    mistakes: 0,
    hints: 0,
    completedAt: g.completedAt,
  });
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
  assert.equal(restoreGame({ ...g, hints: -1 }), null);
  assert.equal(restoreGame({ ...g, paused: 'yes' }), null);
  const brokenCompletion = restoreGame({ ...g, completedAt: '2026-12-13T10:00:00.000Z' });
  assert.equal(brokenCompletion, null, 'a completed game must actually be solved');
  const legacy = { ...g };
  delete legacy.hints;
  delete legacy.paused;
  const restoredLegacy = restoreGame(legacy);
  assert.equal(restoredLegacy?.hints, 0);
  assert.equal(restoredLegacy?.paused, false);
});

test('timer formatting and best times', () => {
  assert.equal(formatTime(61_500), '1:01');
  assert.equal(formatTime(3_723_000), '1:02:03');
  const records = [
    {
      seed: 'a',
      difficulty: 'easy',
      elapsedMs: 300_000,
      mistakes: 0,
      completedAt: '2026-12-13T00:00:00Z',
    },
    {
      seed: 'b',
      difficulty: 'easy',
      elapsedMs: 200_000,
      mistakes: 1,
      completedAt: '2026-12-13T00:00:00Z',
    },
  ];
  assert.equal(bestTime(records, 'easy'), 200_000);
  assert.equal(bestTime(records, 'hard'), null);
});

test('a hint reveals a correct digit, clears peer notes and counts hints, not mistakes', () => {
  let g = newGame(generatePuzzle('hint', 'medium'));
  const [cell] = empties(g);
  const right = g.solution[cell];
  const peer = PEERS[cell].find((p) => g.givens[p] === 0);
  g = toggleNote(g, peer, right);
  assert.equal(hintTarget(g, cell), cell);
  const hinted = revealHint(g, cell, '2026-12-13T10:00:00.000Z');
  assert.equal(hinted.values[cell], right);
  assert.equal(hinted.hints, 1);
  assert.equal(hinted.mistakes, 0);
  assert.equal(hinted.notes[peer] & (1 << right), 0);
  assert.equal(hinted.notes[cell], 0);
  const given = hinted.givens.findIndex((v) => v > 0);
  assert.equal(hintTarget(hinted, given), hintTarget(hinted, null));
  assert.equal(
    hintTarget(g, 999),
    hintTarget(g, null),
    'an invalid preferred cell falls back to the next available cell',
  );
  assert.equal(revealHint(g, 999).hints, 1);
});

test('a hint completes a one-cell-remaining puzzle and records the hint', () => {
  let g = newGame(generatePuzzle('last-hint', 'easy'));
  const emptiesList = empties(g);
  const last = emptiesList[emptiesList.length - 1];
  for (const i of emptiesList.slice(0, -1)) g = placeDigit(g, i, g.solution[i]);
  const done = revealHint(g, last, '2026-12-13T10:00:00.000Z');
  assert.equal(done.completedAt, '2026-12-13T10:00:00.000Z');
  assert.equal(done.hints, 1);
  assert.equal(recordFor(done)?.hints, 1);
});

test('a hint prefers a selected wrong entry and ignores finished games', () => {
  let g = newGame(generatePuzzle('hint-wrong', 'hard'));
  const [cell] = empties(g);
  const right = g.solution[cell];
  const wrong = right === 9 ? 1 : right + 1;
  g = placeDigit(g, cell, wrong);
  assert.equal(hintTarget(g, null), cell);
  const fixed = revealHint(g, null);
  assert.equal(fixed.values[cell], right);
  assert.equal(fixed.mistakes, 1);
  let solved = fixed;
  for (const i of empties(solved))
    if (solved.values[i] !== solved.solution[i]) solved = placeDigit(solved, i, solved.solution[i]);
  assert.equal(hintTarget(solved, null), null);
  assert.equal(revealHint(solved, null), solved);
});

test('pausing freezes the clock and the board until resumed', () => {
  let g = newGame(generatePuzzle('pause', 'medium'));
  const [cell] = empties(g);
  g = addElapsed(g, 5000);
  const paused = togglePause(g);
  assert.equal(paused.paused, true);
  assert.equal(addElapsed(paused, 60_000), paused);
  assert.equal(placeDigit(paused, cell, paused.solution[cell]), paused);
  assert.equal(toggleNote(paused, cell, 1), paused);
  assert.equal(erase(paused, cell), paused);
  assert.equal(undo(paused), paused);
  assert.equal(revealHint(paused, cell), paused);
  const resumed = togglePause(paused);
  assert.equal(resumed.paused, false);
  assert.equal(addElapsed(resumed, 1000).elapsedMs, 6000);
  assert.equal(
    placeDigit(resumed, cell, resumed.solution[cell]).values[cell],
    resumed.solution[cell],
  );
  let done = newGame(generatePuzzle('done-pause', 'easy'));
  for (const i of empties(done)) done = placeDigit(done, i, done.solution[i]);
  assert.equal(togglePause(done), done);
});

test('hasProgress detects entries, notes, hints, mistakes and spent time', () => {
  const fresh = newGame(generatePuzzle('progress', 'easy'));
  assert.equal(hasProgress(fresh), false);
  const [cell] = empties(fresh);
  assert.equal(hasProgress(toggleNote(fresh, cell, 2)), true);
  assert.equal(hasProgress(addElapsed(fresh, 1500)), true);
  assert.equal(hasProgress(placeDigit(fresh, cell, fresh.solution[cell])), true);
  let done = fresh;
  for (const i of empties(done)) done = placeDigit(done, i, done.solution[i]);
  assert.equal(hasProgress(done), false);
});

test('parseRecords rejects malformed history and keeps legacy hint-less records readable', () => {
  assert.deepEqual(parseRecords(null), []);
  assert.deepEqual(parseRecords('not json'), []);
  assert.deepEqual(parseRecords('{}'), []);
  const valid = {
    seed: 'a',
    difficulty: 'easy',
    elapsedMs: 61000,
    mistakes: 2,
    hints: 1,
    completedAt: '2026-12-13T10:00:00.000Z',
  };
  const legacy = {
    seed: 'b',
    difficulty: 'hard',
    elapsedMs: 120000,
    mistakes: 0,
    completedAt: '2026-12-13T11:00:00.000Z',
  };
  const raw = JSON.stringify([
    valid,
    legacy,
    null,
    { ...valid, difficulty: 'insane' },
    { ...valid, elapsedMs: -1 },
    { ...valid, elapsedMs: 'fast' },
    { ...valid, mistakes: 1.5 },
    { ...valid, hints: -2 },
    { ...valid, seed: '' },
    { ...valid, completedAt: 'yesterday' },
  ]);
  assert.deepEqual(parseRecords(raw), [valid, { ...legacy, hints: 0 }]);
});

test('recordStats reports count, best and average per difficulty', () => {
  const records = [
    {
      seed: 'a',
      difficulty: 'easy',
      elapsedMs: 300_000,
      mistakes: 0,
      hints: 0,
      completedAt: '2026-12-13T00:00:00Z',
    },
    {
      seed: 'b',
      difficulty: 'easy',
      elapsedMs: 200_000,
      mistakes: 1,
      hints: 0,
      completedAt: '2026-12-13T00:00:00Z',
    },
    {
      seed: 'c',
      difficulty: 'easy',
      elapsedMs: 100_000,
      mistakes: 0,
      hints: 2,
      completedAt: '2026-12-13T00:00:00Z',
    },
  ];
  assert.deepEqual(recordStats(records, 'easy'), {
    solved: 3,
    bestMs: 100_000,
    averageMs: 200_000,
  });
  assert.deepEqual(recordStats(records, 'hard'), { solved: 0, bestMs: null, averageMs: null });
});
