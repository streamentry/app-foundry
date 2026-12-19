import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLog, needsBackup } from '../src/safety.ts';

const good = { id: 'a', day: '2026-12-01', seconds: 600, completed: true };
const good2 = { id: 'b', day: '2026-12-02', seconds: 300, completed: false };

test('missing or blank saved text is empty', () => {
  assert.equal(classifyLog(null), 'empty');
  assert.equal(classifyLog(''), 'empty');
});

test('text that is not a log array is unreadable', () => {
  assert.equal(classifyLog('{bad'), 'unreadable');
  assert.equal(classifyLog('{"a":1}'), 'unreadable');
});

test('an array of valid rows is ok, including an empty array', () => {
  assert.equal(classifyLog('[]'), 'ok');
  assert.equal(classifyLog(JSON.stringify([good, good2])), 'ok');
});

test('a bad row makes the log partial', () => {
  assert.equal(classifyLog(JSON.stringify([good, { ...good2, seconds: 'x' }])), 'partial');
  assert.equal(classifyLog(JSON.stringify([good, { ...good2, day: '2026-02-30' }])), 'partial');
  assert.equal(classifyLog(JSON.stringify([good, { ...good2, id: 'a' }])), 'partial');
});

test('only partial and unreadable logs need a backup', () => {
  assert.equal(needsBackup('partial'), true);
  assert.equal(needsBackup('unreadable'), true);
  assert.equal(needsBackup('ok'), false);
  assert.equal(needsBackup('empty'), false);
});
