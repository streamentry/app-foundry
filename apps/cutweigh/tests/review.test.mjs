/** Findings of the first code review that can be tested without a screen. The numbers are the reviewer's. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byValue, byWeight, neededPrices } from '../src/domain/costs.ts';
import { csvOf } from '../src/domain/csv.ts';
import { reuse } from '../src/domain/reuse.ts';
import { SETTINGS, WEIGH } from '../src/words.ts';
import { line, must, shut } from './kit.mjs';

test('1: the day of a backup is the day a file was made, not a promise that it was kept', () => {
  assert.match(SETTINGS.copied('1 May'), /file made/i);
  assert.match(SETTINGS.copiedNote, /check/i);
});

test('5: a delivery so small that no cut weighs a gram has a reason, not a crash', () => {
  const old = shut({
    lines: [line('cut', 'A', 3_000, 900), line('cut', 'B', 2_000, 900), line('waste', 'W', 5_000)],
  });
  const { test: t } = must(reuse(old, 1, 100)).value;
  assert.equal(byWeight(t).why, 'no-cuts');
  assert.equal(neededPrices(t, 300).why, 'no-cuts');
  assert.equal(byValue(t).ok, false);
});

test('8: a name with a semicolon or tab stays one cell in every spreadsheet', () => {
  const csv = csvOf([shut({ item: 'x;=1+1' })]);
  assert.ok(csv.includes('"x;=1+1"'));
});

test('9: the warning about too much weight names no button', () => {
  assert.doesNotMatch(WEIGH.tooMuch, /\bNext\b/);
});

test('10: a second tap does nothing until the page is redrawn, and nothing at all once it has been left', async () => {
  const { latch } = await import('../src/domain/latch.ts');
  const l = latch();
  let runs = 0;
  const tap = (outcome) => l.run(() => ((runs += 1), outcome));
  tap('refused');
  tap('stays');
  tap('stays');
  assert.equal(runs, 2);
  l.redrawn();
  tap('left');
  l.redrawn();
  tap('left');
  assert.equal(runs, 3);
});
