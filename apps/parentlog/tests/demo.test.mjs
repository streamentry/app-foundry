import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRecords } from '../src/demoData.ts';
import * as d from '../src/domain/index.ts';

const TODAY = '2026-12-18';

test('demo records are deterministic for a given day', () => {
  assert.deepEqual(demoRecords(TODAY), demoRecords(TODAY));
});

test('demo records survive the backup round trip, which runs the app own entry reader and integrity checks', () => {
  const demo = demoRecords(TODAY);
  const backup = d.makeBackup(demo, new Date('2026-12-18T00:00:00Z'));
  const parsed = d.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.entries.length, demo.entries.length);
  assert.deepEqual(parsed.entries, demo.entries);
  assert.deepEqual(parsed.settings, demo.settings);
});

test('demo sequence numbers run 1 to n and the counter is the next free number', () => {
  const demo = demoRecords(TODAY);
  assert.deepEqual(demo.entries.map((e) => e.seq).sort((a, b) => a - b), demo.entries.map((_, i) => i + 1));
  assert.equal(demo.counters.nextSeq, demo.entries.length + 1);
});

test('week strip shows on time, late, missed and cancelled days, oldest first', () => {
  const demo = demoRecords(TODAY);
  const states = d.weekCells(demo.entries, TODAY).map((c) => c.state);
  assert.deepEqual(states, ['onTime', 'onTime', 'late', 'missed', 'onTime', 'cancelled', 'onTime']);
  for (const state of ['onTime', 'late', 'missed', 'cancelled']) assert.ok(states.includes(state), `missing ${state}`);
  const summary = d.handoverSummary(demo.entries, d.weekCells(demo.entries, TODAY)[0].key, TODAY);
  assert.deepEqual(summary, { total: 7, onTime: 4, late: 1, missed: 1, cancelled: 1 });
});

test('balance: 102.75 owed to me, the disputed boots included and reported as disputed, the settled dentist bill excluded', () => {
  // School trip 45.00 (me, 50%) 22.50 + swim 96.00 (me, 50%) 48.00 + boots 64.50 (me, 50%, disputed) 32.25 = 102.75.
  // Dentist 120.00 paid by the other parent is SETTLED, so isOpenExpense excludes it.
  const balance = d.computeBalance(demoRecords(TODAY).entries);
  assert.equal(balance.owedToMeMinor, 10275);
  assert.equal(balance.iOweMinor, 0);
  assert.equal(balance.netMinor, 10275);
  assert.equal(balance.disputedMinor, 3225);
  assert.equal(balance.openCount, 3);
});

test('the demo includes one handover revision that shows history', () => {
  const revised = demoRecords(TODAY).entries.filter((e) => e.revisions.length > 0 && e.kind === 'handover');
  assert.equal(revised.length, 1);
  assert.equal(revised[0].revisions[0].changes[0].field, 'place');
  assert.equal(revised[0].revisions[0].changes[0].after, 'Home, side gate');
});

test('demo uses only first names and no real-looking surname', () => {
  const demo = demoRecords(TODAY);
  assert.deepEqual([...demo.settings.children], ['Mia', 'Leo']);
  assert.equal(demo.settings.otherParentLabel, 'Sam');
  const text = JSON.stringify(demo.entries);
  assert.equal(/[A-Z][a-z]+ [A-Z][a-z]+/.test(text), false, 'two capitalised words in a row');
});

test('demo screen names map to routes, anything else to none', async () => {
  const { demoRoute, DEMO_REVISED_ENTRY_ID } = await import('../src/demoRoute.ts');
  assert.deepEqual(demoRoute('/handover-form'), { pathname: '/handover-form' });
  assert.deepEqual(demoRoute('/expenses'), { pathname: '/expenses' });
  assert.deepEqual(demoRoute('/report'), { pathname: '/report' });
  assert.deepEqual(demoRoute('/entry'), { pathname: '/entry/[id]', params: { id: DEMO_REVISED_ENTRY_ID } });
  for (const v of [undefined, null, '', '/', '/settings', 'report', 1]) assert.equal(demoRoute(v), null);
});

test('the demo entry the entry screen opens has a recorded revision', async () => {
  const { DEMO_REVISED_ENTRY_ID } = await import('../src/demoRoute.ts');
  const entry = demoRecords(TODAY).entries.find((e) => e.id === DEMO_REVISED_ENTRY_ID);
  assert.ok(entry && entry.revisions.length > 0);
});
