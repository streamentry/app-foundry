import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('a positive position leans collected', () => {
  assert.equal(d.positionLean(1), 'collected');
  assert.equal(d.positionLean(1_000_000), 'collected');
});

test('a negative position leans paid', () => {
  assert.equal(d.positionLean(-1), 'paid');
  assert.equal(d.positionLean(-1_000_000), 'paid');
});

test('a zero position is even', () => {
  assert.equal(d.positionLean(0), 'even');
});

test('large values keep their lean', () => {
  assert.equal(d.positionLean(Number.MAX_SAFE_INTEGER), 'collected');
  assert.equal(d.positionLean(-Number.MAX_SAFE_INTEGER), 'paid');
});

test('lean words never give tax advice or name a payee', () => {
  const pattern = /\b(owe|due|refund|pay|liable)\b/i;
  for (const word of Object.values(d.LEAN_WORDS)) {
    assert.doesNotMatch(word, pattern);
    assert.doesNotMatch(word, /HMRC|IRS/);
  }
});
