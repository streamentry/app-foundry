import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoRecords, DEMO_QUOTE_ID } from '../src/demoData.ts';
import { makeBackup, parseBackup, quoteTotals } from '../src/domain/index.ts';

const TODAY = '2026-12-18';

test('demo records are valid quotes in number order with the draft last', () => {
  const d = demoRecords(TODAY);
  assert.deepEqual(d.quotes.map((q) => q.number), [1, 2, 3, 4]);
  assert.deepEqual(d.quotes.map((q) => q.status), ['accepted', 'sent', 'sent', 'draft']);
  assert.equal(d.quotes[3].id, DEMO_QUOTE_ID);
  assert.equal(d.quotes[3].rooms.length, 4);
  for (const q of d.quotes) assert.ok(quoteTotals(q).totalMinor > 0);
  assert.equal(d.settings.setupDone, true);
});

test('demo dates never fall after today', () => {
  for (const q of demoRecords(TODAY).quotes) {
    assert.ok(q.createdOn <= TODAY);
    if (q.sentOn) assert.ok(q.sentOn <= TODAY);
  }
});

test('demo records survive the backup round trip', () => {
  const d = demoRecords(TODAY);
  const backup = makeBackup(d.settings, 5, d.quotes, d.tombstones, new Date('2026-12-18T00:00:00Z'));
  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.quotes.length, 4);
});
