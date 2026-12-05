import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRateMicros } from '../src/domain/money.ts';
import { readTrip, readSettings } from '../src/domain/read.ts';
import { makeTrip } from '../src/domain/validate.ts';

test('rates: one "." or "," is the decimal mark on any device separator', () => {
  assert.equal(parseRateMicros('1.085'), 1_085_000);
  assert.equal(parseRateMicros('1,085'), 1_085_000);
});

test('rates: grouping and multiple separators are rejected', () => {
  for (const bad of ['1.234.567', '1,234,567', '1.234,5', '1,234.5', '']) {
    assert.throws(() => parseRateMicros(bad), RangeError);
  }
});

test('restore: a missing exit or thresholdMinor key is rejected, explicit null accepted', () => {
  const t = { id: 't1', place: 'FR', entry: '2026-03-01', exit: null, note: '', planned: false };
  assert.equal(readTrip(t).exit, null);
  const noExit = { ...t };
  delete noExit.exit;
  assert.throws(() => readTrip(noExit), /exit/);
  const s = { nearDays: 14, homeCurrency: 'USD', thresholdMinor: null, setupDone: true };
  assert.equal(readSettings(s).thresholdMinor, null);
  const noThreshold = { ...s };
  delete noThreshold.thresholdMinor;
  assert.throws(() => readSettings(noThreshold), /thresholdMinor/);
});

test('notes: ordinary dates pass, account-like digit runs are rejected', () => {
  const base = { id: 't1', place: 'FR', entry: '2026-03-01', exit: '2026-03-02', planned: false };
  assert.equal(makeTrip({ ...base, note: 'moved from 2026-03-01' }, null).note, 'moved from 2026-03-01');
  assert.equal(makeTrip({ ...base, note: 'flight 12 on 3 May 2026' }, null).note, 'flight 12 on 3 May 2026');
  for (const note of ['acct 12345678', 'acct 1234 5678', 'iban 1234-5678-90', 'passport 123456789 on 2026-03-01']) {
    assert.throws(() => makeTrip({ ...base, note }, null), RangeError);
  }
});
