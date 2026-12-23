import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError, withRetry } from '../scripts/retry.mjs';

/** Fails with each error in turn, then succeeds. */
function downloadAfter(...errors) {
  const calls = { count: 0 };
  const download = async () => {
    const error = errors[calls.count++];
    if (error) throw error;
    return 'model';
  };
  return { calls, download };
}

function recordedWaits() {
  const slept = [];
  return { slept, options: { waits: [1, 2, 3], sleep: async (ms) => void slept.push(ms) } };
}

test('a gateway timeout or a dropped connection is tried again, waiting longer each time', async () => {
  const { calls, download } = downloadAfter(new HttpError(504), new TypeError('fetch failed'));
  const { slept, options } = recordedWaits();
  assert.equal(await withRetry(download, options), 'model');
  assert.equal(calls.count, 3);
  assert.deepEqual(slept, [1, 2]);
});

test('an outage that does not end still fails', async () => {
  const { calls, download } = downloadAfter(...Array(9).fill(new HttpError(504)));
  await assert.rejects(withRetry(download, recordedWaits().options), /Model download failed: 504/);
  assert.equal(calls.count, 4);
});

test('a missing file or a wrong model is not tried again', async () => {
  for (const error of [new HttpError(404), new Error('Model digest mismatch: tiny')]) {
    const { calls, download } = downloadAfter(error);
    await assert.rejects(withRetry(download, recordedWaits().options), error);
    assert.equal(calls.count, 1);
  }
});
