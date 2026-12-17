import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { statement } from './fixtures.mjs';

test('difference chip is null until a statement is typed in', () => {
  assert.equal(d.differenceChip(21050, null, 'USD'), null);
});

test('difference chip shows the amount the bill asks for more than the statement', () => {
  const chip = d.differenceChip(21050, statement, 'USD');
  assert.equal(chip.kind, 'more');
  assert.equal(chip.text, '$150.50 more');
  assert.equal(chip.spoken, 'Bill asks $150.50 more than the statement shows');
});

test('difference chip shows the amount the bill asks for less than the statement', () => {
  const chip = d.differenceChip(2000, statement, 'USD');
  assert.equal(chip.kind, 'less');
  assert.equal(chip.text, '$40.00 less');
  assert.equal(chip.spoken, 'Bill asks $40.00 less than the statement shows');
});

test('difference chip says Matches when the amounts are equal', () => {
  const chip = d.differenceChip(6000, statement, 'USD');
  assert.equal(chip.kind, 'match');
  assert.equal(chip.text, 'Matches');
  assert.equal(chip.spoken, 'Bill matches the statement');
});

test('difference chip keeps exact cents', () => {
  assert.equal(d.differenceChip(6001, statement, 'USD').text, '$0.01 more');
  assert.equal(d.differenceChip(5999, statement, 'USD').text, '$0.01 less');
});

test('difference chip never says the bill is wrong', () => {
  for (const asked of [21050, 2000, 6000, 6001]) {
    const chip = d.differenceChip(asked, statement, 'USD');
    assert.ok(!/wrong|overcharg|error/i.test(chip.text));
    assert.ok(!/wrong|overcharg|error/i.test(chip.spoken));
  }
});
