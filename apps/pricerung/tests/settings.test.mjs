import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSettings, currencyForTag, DEFAULT_SETTINGS } from '../src/domain/settings.ts';

test('first run takes the currency from the region', () => {
  assert.equal(currencyForTag('en-GB'), 'GBP');
  assert.equal(currencyForTag('zh-Hant-JP'), 'JPY');
  assert.equal(currencyForTag('en'), 'USD');
  assert.equal(currencyForTag('vi-VN'), 'VND');
});
test('round trip and damaged fields', () => {
  const s = { ...DEFAULT_SETTINGS, nudges: { stale: true, close: false, hour: 18 }, nudgeAsked: true, lastOpenAt: 5,
    log: { planned: { kind: 'stale', line: 2, at: 9, itemId: 'i', title: 't', body: 'b' }, history: [{ kind: 'close', line: 1, at: 3, itemId: 'i' }], ignored: 1 } };
  assert.deepEqual(parseSettings(JSON.stringify(s)), s);
  assert.deepEqual(parseSettings('{bad'), DEFAULT_SETTINGS);
  const odd = parseSettings(JSON.stringify({ ...s, staleDays: 3, nudges: { stale: 'yes', hour: 99 }, log: { planned: {}, history: [1], ignored: -1 } }));
  assert.deepEqual([odd.staleDays, odd.nudges, odd.log], [14, { stale: false, close: false, hour: 10 }, { planned: null, history: [], ignored: 0 }]);
});
