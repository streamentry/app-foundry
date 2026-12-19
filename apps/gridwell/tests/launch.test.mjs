import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchPlan } from '../src/launch.ts';
import { generatePuzzle, newGame, placeDigit, solve, dailySeed } from '../src/domain.ts';

const TODAY = dailySeed('2026-12-14');
const EARLIER = dailySeed('2026-12-13');

/** Builds a finished game for the seed by filling the solution, so completedAt is set through the real domain path. */
function finishedGame(seed, difficulty = 'easy') {
  const puzzle = generatePuzzle(seed, difficulty);
  let game = newGame(puzzle);
  const solution = solve(puzzle.givens);
  assert.ok(solution, 'puzzle must be solvable');
  for (let i = 0; i < 81; i++) {
    if (game.givens[i] === 0) game = placeDigit(game, i, solution[i], '2026-12-14T10:00:00.000Z');
  }
  assert.notEqual(game.completedAt, null);
  return game;
}

function unfinishedGame(seed) {
  return newGame(generatePuzzle(seed, 'easy'));
}

const record = (seed) => ({ seed, difficulty: 'easy', elapsedMs: 60000, mistakes: 0, completedAt: '2026-12-13T10:00:00.000Z' });

test('no saved game starts today\'s daily', () => {
  assert.equal(launchPlan(null, TODAY, []), 'startDaily');
});

test('unfinished game resumes', () => {
  assert.equal(launchPlan(unfinishedGame(TODAY), TODAY, []), 'resume');
});

test('unfinished game resumes even when today\'s daily is not in records', () => {
  assert.equal(launchPlan(unfinishedGame(EARLIER), TODAY, []), 'resume');
});

test('finished today\'s daily resumes to show the solved card', () => {
  assert.equal(launchPlan(finishedGame(TODAY), TODAY, []), 'resume');
});

test('finished earlier daily starts today\'s daily', () => {
  assert.equal(launchPlan(finishedGame(EARLIER), TODAY, []), 'startDaily');
});

test('finished random game starts today\'s daily', () => {
  assert.equal(launchPlan(finishedGame('random-abc'), TODAY, []), 'startDaily');
});

test('finished earlier daily resumes when today\'s daily is already in records', () => {
  assert.equal(launchPlan(finishedGame(EARLIER), TODAY, [record(TODAY)]), 'resume');
});

test('finished random game starts today\'s daily when only an earlier daily is in records', () => {
  assert.equal(launchPlan(finishedGame('random-abc'), TODAY, [record(EARLIER)]), 'startDaily');
});
