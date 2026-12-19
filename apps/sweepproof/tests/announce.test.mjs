import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulkAnnouncement, finishAnnouncement, resultAnnouncement } from '../src/domain/announce.ts';

test('resultAnnouncement names each state with the marked count', () => {
  assert.equal(resultAnnouncement('Mop floors', 'done', 4, 10), 'Mop floors done. 4 of 10 marked.');
  assert.equal(resultAnnouncement('Clean sinks', 'skipped', 2, 3), 'Clean sinks skipped. 2 of 3 marked.');
  assert.equal(resultAnnouncement('Check lock', 'issue', 5, 9), 'Check lock issue noted. 5 of 9 marked.');
  assert.equal(resultAnnouncement('Restock soap', 'pending', 0, 4), 'Restock soap cleared. 0 of 4 marked.');
});

test('bulkAnnouncement uses singular for one task and plural otherwise', () => {
  assert.equal(bulkAnnouncement('Restrooms', 3), '3 tasks in Restrooms marked done.');
  assert.equal(bulkAnnouncement('Restrooms', 1), '1 task in Restrooms marked done.');
});

test('finishAnnouncement uses singular for one minute and plural otherwise', () => {
  assert.equal(finishAnnouncement(42), 'Visit finished, 42 minutes.');
  assert.equal(finishAnnouncement(1), 'Visit finished, 1 minute.');
  assert.equal(finishAnnouncement(0), 'Visit finished, 0 minutes.');
});
