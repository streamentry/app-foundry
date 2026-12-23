import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchModel } from '../scripts/fetch-model.mjs';

const answers = (...statuses) => {
  const calls = [];
  const fetch = async (url) => {
    calls.push(url);
    const status = statuses[Math.min(calls.length, statuses.length) - 1];
    if (status === 'offline') throw new TypeError('fetch failed');
    return new Response(status === 200 ? 'model' : null, { status });
  };
  return { calls, fetch };
};

test('a model host that is down for a moment is asked again', async () => {
  const { calls, fetch } = answers(504, 'offline', 429, 200);
  const pauses = [];
  const response = await fetchModel('https://example.test/m', { fetch, pause: async (ms) => pauses.push(ms), log: () => {} });
  assert.equal(await response.text(), 'model');
  assert.equal(calls.length, 4);
  assert.deepEqual(pauses, [10_000, 30_000, 60_000]);
});

test('a host that stays down fails with its last answer', async () => {
  const { calls, fetch } = answers(504);
  await assert.rejects(
    fetchModel('https://example.test/m', { fetch, pause: async () => {}, log: () => {} }),
    /Model download failed: 504/,
  );
  assert.equal(calls.length, 5);
});

test('a missing model fails at once', async () => {
  const { calls, fetch } = answers(404);
  await assert.rejects(
    fetchModel('https://example.test/m', { fetch, pause: async () => {}, log: () => {} }),
    /Model download failed: 404/,
  );
  assert.equal(calls.length, 1);
});
