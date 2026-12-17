import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  makeArea,
  makeTask,
  minutesToClock,
  nextPosition,
  orderedChecklist,
  siteMatchesQuery,
  MASK_ALL,
} from '../src/domain/index.ts';
import { sampleChecklist, sampleSite } from './helpers.mjs';

test('makeSite trims and keeps valid values', () => {
  const s = sampleSite({ name: '  Harbor Dental  ' });
  assert.equal(s.name, 'Harbor Dental');
  assert.equal(s.windowStart, 1320);
  assert.equal(s.windowEnd, 300);
});

test('makeSite rejects invalid input', () => {
  assert.throws(() => sampleSite({ name: '   ' }), /required/);
  assert.throws(() => sampleSite({ weekdays: 128 }), /mask/);
  assert.throws(() => sampleSite({ weekdays: -1 }), /mask/);
  assert.throws(() => sampleSite({ windowStart: 60, windowEnd: null }), /both/);
  assert.throws(() => sampleSite({ windowStart: 60, windowEnd: 60 }), /differ/);
  assert.throws(() => sampleSite({ windowStart: 1440, windowEnd: 5 }), RangeError);
  assert.throws(() => sampleSite({ contactPhone: 'call me' }), /Phone/);
  assert.throws(() => sampleSite({ contactEmail: 'nope' }), /Email/);
  assert.throws(() => sampleSite({ startDate: '2026-02-30' }), /date/);
  assert.throws(() => sampleSite({ id: 'bad id' }), /id/);
  assert.throws(() => sampleSite({ name: 'x'.repeat(81) }), /too long/);
});

test('a site may expect no weekdays, all weekdays, and no window', () => {
  assert.equal(sampleSite({ weekdays: 0 }).weekdays, 0);
  assert.equal(
    sampleSite({ weekdays: MASK_ALL, windowStart: null, windowEnd: null }).windowEnd,
    null,
  );
});

test('area and task validation', () => {
  assert.throws(() => makeArea({ id: 'a', siteId: 's', name: '', position: 0 }), /required/);
  assert.throws(() => makeArea({ id: 'a', siteId: 's', name: 'Entry', position: -1 }), RangeError);
  assert.throws(
    () => makeTask({ id: 't', siteId: 's', areaId: 'a', name: 'x', position: 1.5 }),
    RangeError,
  );
  assert.equal(
    makeTask({ id: 't', siteId: 's', areaId: 'a', name: ' Mop ', position: 0 }).name,
    'Mop',
  );
});

test('orderedChecklist sorts areas then tasks by position', () => {
  const { areas, tasks } = sampleChecklist();
  const list = orderedChecklist('site1', areas, tasks);
  assert.deepEqual(
    list.map((g) => g.area.name),
    ['Entry', 'Restrooms'],
  );
  assert.deepEqual(
    list[1].tasks.map((t) => t.name),
    ['Clean sinks', 'Restock soap'],
  );
  assert.deepEqual(orderedChecklist('other', areas, tasks), []);
});

test('nextPosition and minutesToClock', () => {
  assert.equal(nextPosition([]), 0);
  assert.equal(nextPosition([{ position: 0 }, { position: 4 }]), 5);
  assert.equal(minutesToClock(0), '00:00');
  assert.equal(minutesToClock(1319), '21:59');
});

test('site picker search matches name, address and contact without case or surrounding spaces', () => {
  const s = sampleSite();
  assert.equal(siteMatchesQuery(s, ''), true);
  assert.equal(siteMatchesQuery(s, '   '), true);
  assert.equal(siteMatchesQuery(s, '  harbor '), true);
  assert.equal(siteMatchesQuery(s, 'PIER'), true);
  assert.equal(siteMatchesQuery(s, 'pat manager'), true);
  assert.equal(siteMatchesQuery(s, '555 010'), true);
  assert.equal(siteMatchesQuery(s, '5550100199'), true);
  assert.equal(siteMatchesQuery(s, '555999'), false);
  assert.equal(siteMatchesQuery(s, 'downtown'), false);
});
