import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewBest } from '../src/best.ts';

const rec = (overrides = {}) => ({
  seed: 'daily-2026-12-14',
  difficulty: 'easy',
  elapsedMs: 60_000,
  mistakes: 0,
  completedAt: '2026-12-14T10:00:00.000Z',
  ...overrides,
});

test('null record is never a new best', () => {
  assert.equal(isNewBest([rec()], null), false);
});

test('first solve of a level is not a new best', () => {
  const only = rec({ seed: 'a', completedAt: '2026-12-01T00:00:00.000Z' });
  assert.equal(isNewBest([only], only), false);
});

test('faster than all other records of the level is a new best', () => {
  const older = rec({ seed: 'a', elapsedMs: 90_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const slower = rec({ seed: 'b', elapsedMs: 120_000, completedAt: '2026-12-02T00:00:00.000Z' });
  const fastest = rec({ seed: 'c', elapsedMs: 45_000, completedAt: '2026-12-03T00:00:00.000Z' });
  assert.equal(isNewBest([older, slower, fastest], fastest), true);
});

test('tie with another record of the level is not a new best', () => {
  const other = rec({ seed: 'a', elapsedMs: 60_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const current = rec({ seed: 'b', elapsedMs: 60_000, completedAt: '2026-12-02T00:00:00.000Z' });
  assert.equal(isNewBest([other, current], current), false);
});

test('slower than a record of the level is not a new best', () => {
  const faster = rec({ seed: 'a', elapsedMs: 30_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const current = rec({ seed: 'b', elapsedMs: 50_000, completedAt: '2026-12-02T00:00:00.000Z' });
  assert.equal(isNewBest([faster, current], current), false);
});

test('faster records in another difficulty are ignored', () => {
  const hardFast = rec({ seed: 'a', difficulty: 'hard', elapsedMs: 10_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const easyOther = rec({ seed: 'b', elapsedMs: 80_000, completedAt: '2026-12-02T00:00:00.000Z' });
  const current = rec({ seed: 'c', elapsedMs: 50_000, completedAt: '2026-12-03T00:00:00.000Z' });
  assert.equal(isNewBest([hardFast, easyOther, current], current), true);
});

test('a record that is not in the list is not a new best', () => {
  const listed = rec({ seed: 'a', elapsedMs: 90_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const absent = rec({ seed: 'z', elapsedMs: 10_000, completedAt: '2026-12-09T00:00:00.000Z' });
  assert.equal(isNewBest([listed], absent), false);
});

test('a structurally equal copy of a stored record is found', () => {
  const stored = rec({ seed: 'a', elapsedMs: 90_000, completedAt: '2026-12-01T00:00:00.000Z' });
  const fastest = rec({ seed: 'b', elapsedMs: 45_000, completedAt: '2026-12-03T00:00:00.000Z' });
  const copy = { ...fastest };
  assert.notEqual(copy, fastest);
  assert.equal(isNewBest([stored, fastest], copy), true);
});
