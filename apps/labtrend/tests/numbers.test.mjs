import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('parseFixed stores the typed value as an integer mantissa at the test decimals', () => {
  assert.equal(d.parseFixed('5.7', 1), 57);
  assert.equal(d.parseFixed('5', 1), 50);
  assert.equal(d.parseFixed('0.05', 2), 5);
  assert.equal(d.parseFixed('.5', 1), 5);
  assert.equal(d.parseFixed('1234567.123', 3), 1_234_567_123);
  assert.equal(d.parseFixed('0', 2), 0);
  assert.equal(d.parseFixed(' 98 ', 0), 98);
});

test('parseFixed rejects too many decimals instead of rounding', () => {
  assert.throws(() => d.parseFixed('5.70', 1), /1 decimal/);
  assert.throws(() => d.parseFixed('5.5', 0), /whole numbers/);
  assert.throws(() => d.parseFixed('0.0001', 3), /3 decimals/);
});

test('parseFixed rejects signs, units, blanks and oversized numbers', () => {
  for (const bad of ['', '  ', '-5', '+5', '5%', 'abc', '5.', '5..7', '1e3', '12345678', '5 7']) {
    assert.throws(() => d.parseFixed(bad, 1), RangeError, `"${bad}" should be rejected`);
  }
});

test('parseFixed accepts a decimal comma on comma devices and keeps the leading-zero rule', () => {
  assert.equal(d.parseFixed('5,7', 1, ','), 57);
  assert.equal(d.parseFixed('5.7', 1, ','), 57);
  assert.equal(d.parseFixed('1.250', 0, ','), 1250);
  assert.equal(d.parseFixed('0.500', 3, ','), 500);
  assert.throws(() => d.parseFixed('5,7', 1, '.'), RangeError);
});

test('parseFlexible keeps the decimals as typed, up to three', () => {
  assert.deepEqual(d.parseFlexible('12.50'), { mantissa: 1250, decimals: 2 });
  assert.deepEqual(d.parseFlexible('500'), { mantissa: 500, decimals: 0 });
  assert.deepEqual(d.parseFlexible('0,25', ','), { mantissa: 25, decimals: 2 });
  assert.throws(() => d.parseFlexible('0.1234'), /at most 3/);
});

test('parseOptionalFixed gives null for empty text', () => {
  assert.equal(d.parseOptionalFixed('', 1), null);
  assert.equal(d.parseOptionalFixed('  ', 1), null);
  assert.equal(d.parseOptionalFixed('4.0', 1), 40);
});

test('formatValue always shows the stored decimals', () => {
  assert.equal(d.formatValue(57, 1), '5.7');
  assert.equal(d.formatValue(50, 1), '5.0');
  assert.equal(d.formatValue(5, 2), '0.05');
  assert.equal(d.formatValue(0, 2), '0.00');
  assert.equal(d.formatValue(1234, 0), '1234');
  assert.equal(d.formatValue(57, 1, ','), '5,7');
  assert.equal(d.formatValue(-3, 1), '-0.3');
});

test('formatSigned adds a plus only for increases', () => {
  assert.equal(d.formatSigned(3, 1), '+0.3');
  assert.equal(d.formatSigned(-3, 1), '-0.3');
  assert.equal(d.formatSigned(0, 1), '0.0');
});

test('percent change is round-half-up basis points, once, symmetric around zero', () => {
  assert.equal(d.percentChangeBps(57, 54), -526); // 30000 / 57 = 526.3
  assert.equal(d.percentChangeBps(10, 15), 5000);
  assert.equal(d.percentChangeBps(32, 33), 313); // 312.5 rounds up
  assert.equal(d.percentChangeBps(32, 31), -313); // mirrors the increase
  assert.equal(d.percentChangeBps(3, 1), -6667); // 6666.67
  assert.equal(d.percentChangeBps(50, 50), 0);
});

test('percent change is not shown when the previous value is zero', () => {
  assert.equal(d.percentChangeBps(0, 5), null);
  assert.equal(d.percentChangeBps(0, 0), null);
});

test('formatBps writes two decimals and follows the device separator', () => {
  assert.equal(d.formatBps(526), '5.26');
  assert.equal(d.formatBps(-526), '-5.26');
  assert.equal(d.formatBps(5), '0.05');
  assert.equal(d.formatBps(10_000), '100.00');
  assert.equal(d.formatBps(526, ','), '5,26');
});

test('mulDivRoundHalfUp is exact for large values and rejects bad input', () => {
  assert.equal(d.mulDivRoundHalfUp(9_999_999_999, 10_000, 1), 99_999_999_990_000);
  assert.equal(d.mulDivRoundHalfUp(1, 1, 2), 1);
  assert.throws(() => d.mulDivRoundHalfUp(-1, 1, 1), RangeError);
  assert.throws(() => d.mulDivRoundHalfUp(1, 1, 0), RangeError);
});

test('comma locale: a dot is only thousands grouping when it cannot be a decimal', () => {
  for (const [decimals, text, mantissa] of [
    [0, '1.250', 1250], [1, '1.250', 12500], [2, '1.250', 125000], [3, '1.250', 1250],
    [3, '1.250,5', 1250500], [0, '1.250.000', 1250000],
  ]) {
    assert.equal(d.parseFixed(text, decimals, ','), mantissa, `${text} at ${decimals} decimals`);
  }
  assert.equal(d.parseFixed('1.25', 2, ','), 125);
  assert.equal(d.parseFixed('1,250', 3, ','), 1250);
  assert.equal(d.parseFixed('1.250,5', 2, ','), 125050);
  // sep ".": "1.250" is always a dot decimal at any allowed precision.
  assert.equal(d.parseFixed('1.250', 3, '.'), 1250);
  assert.throws(() => d.parseFixed('1.250', 2, '.'), RangeError);
  assert.equal(d.parseFixed('1.2', 1, '.'), 12);
});

test('parseFlexible never reads a lone dot group as thousands', () => {
  assert.deepEqual(d.parseFlexible('1.250', ','), { mantissa: 1250, decimals: 3 });
});
