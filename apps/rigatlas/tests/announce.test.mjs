import assert from 'node:assert/strict';
import { test } from 'node:test';
import { savedMessage, warningToAnnounce } from '../src/domain/announce.ts';

const warn = (text) => ({ tone: 'warn', text });
const ok = (text) => ({ tone: 'ok', text });

test('ok to warn announces the warning', () => {
  assert.equal(warningToAnnounce(null, warn('Lower than 200 mi on 2026-03-10 · Save will ask')), 'Lower than 200 mi on 2026-03-10 · Save will ask');
});

test('the same warning twice does not announce again', () => {
  const text = 'Lower than 200 mi on 2026-03-10 · Save will ask';
  assert.equal(warningToAnnounce(text, warn(text)), null);
});

test('a different warning announces', () => {
  assert.equal(warningToAnnounce('Lower than 200 mi on 2026-03-10 · Save will ask', warn('Higher than 300 mi on 2026-05-10 · Save will ask')), 'Higher than 300 mi on 2026-05-10 · Save will ask');
});

test('warning to ok does not announce', () => {
  assert.equal(warningToAnnounce('Lower than 200 mi on 2026-03-10 · Save will ask', ok('Up 50 mi since 2026-03-10')), null);
});

test('no hint does not announce', () => {
  assert.equal(warningToAnnounce('Lower than 200 mi on 2026-03-10 · Save will ask', null), null);
  assert.equal(warningToAnnounce(null, null), null);
});

test('ok hint does not announce from a clean start', () => {
  assert.equal(warningToAnnounce(null, ok('First reading for this meter')), null);
});

test('saved messages', () => {
  assert.equal(savedMessage('service'), 'Service saved');
  assert.equal(savedMessage('reading'), 'Reading saved');
});
