import test from 'node:test';
import assert from 'node:assert/strict';
import { changeSentence } from '../src/domain/changeLine.ts';

test('a fall reads "Down" with an unsigned amount', () => {
  assert.equal(changeSentence('down', '0.3', '-5.26%', '3 Mar 2026'), 'Down 0.3 (-5.26%) since 3 Mar 2026');
});

test('a stray sign on the amount is dropped, never "Down +0.1"', () => {
  assert.equal(changeSentence('down', '+0,1', '-1,69%', '3 Oct 2026'), 'Down 0,1 (-1,69%) since 3 Oct 2026');
  assert.equal(changeSentence('up', '-2', '+4.00%', 'May'), 'Up 2 (+4.00%) since May');
});

test('no percent when the previous value was zero', () => {
  assert.equal(changeSentence('up', '1.0', '', '1 Jan 2026'), 'Up 1.0 since 1 Jan 2026');
});
