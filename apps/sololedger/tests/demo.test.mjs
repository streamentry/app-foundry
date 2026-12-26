import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupJson, makeBackup, parseBackup, quarterStartFor, quarterStatus, shiftQuarter } from '../src/domain/index.ts';
import { DEMO_ENTRY_ID, demoRecords } from '../src/demoData.ts';
import { demoRoute } from '../src/demoRoute.ts';

const TODAYS = ['2026-12-26', '2026-10-01', '2027-02-14', '2026-06-30'];

test('demo records pass a full backup restore on any day', () => {
  for (const today of TODAYS) {
    const r = demoRecords(today);
    const parsed = parseBackup(backupJson(makeBackup(r, new Date('2026-12-26T00:00:00Z'))));
    assert.equal(parsed.entries.length, r.entries.length);
  }
});

test('demo: last quarter closed, this one open, nothing dated after today', () => {
  for (const today of TODAYS) {
    const r = demoRecords(today);
    const current = quarterStartFor(today, 1);
    assert.equal(quarterStatus(r.quarterEvents, shiftQuarter(current, -1)), 'closed');
    assert.equal(quarterStatus(r.quarterEvents, current), 'open');
    assert.ok(r.entries.every((e) => e.date <= today));
    assert.ok(r.entries.some((e) => e.status === 'void'));
    assert.ok(r.entries.some((e) => e.adjustsId !== null && e.date >= current));
    assert.ok(r.entries.some((e) => e.id === DEMO_ENTRY_ID));
  }
});

test('demoRoute maps only known paths', () => {
  const starts = { current: '2026-10-01', previous: '2026-07-01' };
  assert.deepEqual(demoRoute('/entry', starts), { pathname: '/entry/[id]', params: { id: DEMO_ENTRY_ID } });
  assert.deepEqual(demoRoute('/quarter-closed', starts), { pathname: '/quarter', params: { start: '2026-07-01' } });
  assert.deepEqual(demoRoute('/entry-form', starts), { pathname: '/entry-form' });
  assert.equal(demoRoute('/settings', starts), null);
  assert.equal(demoRoute(undefined, starts), null);
});
