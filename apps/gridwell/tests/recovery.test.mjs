import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recoveryPlan, UNREADABLE_SUFFIX } from '../src/recovery.ts';

test('no backup when there is no saved game', () => {
  assert.deepEqual(recoveryPlan(null, false, null), { backup: false });
});

test('no backup when the saved text is empty', () => {
  assert.deepEqual(recoveryPlan('', false, null), { backup: false });
});

test('no backup when the saved game is readable', () => {
  assert.deepEqual(recoveryPlan('{"ok":true}', true, null), { backup: false });
});

test('unreadable saved game is backed up with its exact raw text', () => {
  const raw = '{"broken": ';
  assert.deepEqual(recoveryPlan(raw, false, null), { backup: true, raw });
});

test('an existing backup is never replaced', () => {
  assert.deepEqual(recoveryPlan('{"broken": ', false, 'older backup'), { backup: false });
});

test('backup key suffix is stable', () => {
  assert.equal(UNREADABLE_SUFFIX, '.unreadable');
});
