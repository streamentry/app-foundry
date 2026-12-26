import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTaskResult, startVisit, voidVisit } from '../src/domain/index.ts';
import { recentIssues } from '../src/domain/openIssues.ts';
import { at, sampleChecklist, sampleSite } from './helpers.mjs';

const TODAY = '2026-12-10';
const site = sampleSite();
const { areas, tasks } = sampleChecklist();

/** A visit on `date` (local midnight + hour), with the given result states. */
function visitOn(id, date, hour, results = {}) {
  const [y, m, d] = date.split('-').map(Number);
  let v = startVisit({ id, siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(y, m, d, hour, 0) });
  for (const [taskId, [state, note]] of Object.entries(results)) {
    v = state === 'skipped'
      ? setTaskResult(v, taskId, 'skipped', { skipReason: 'time', note: note ?? '' })
      : setTaskResult(v, taskId, state, { note: note ?? '' });
  }
  return v;
}

test('an issue inside the window is returned with site, area, task and note', () => {
  const v = visitOn('v1', '2026-12-09', 22, { t2: ['issue', 'Leak under sink'] });
  const out = recentIssues([site], [v], TODAY, 7);
  assert.equal(out.length, 1);
  assert.equal(out[0].visitId, 'v1');
  assert.equal(out[0].siteId, 'site1');
  assert.equal(out[0].siteName, 'Harbor Dental');
  assert.equal(out[0].date, '2026-12-09');
  assert.equal(out[0].areaName, 'Restrooms');
  assert.equal(out[0].taskName, 'Clean sinks');
  assert.equal(out[0].note, 'Leak under sink');
  assert.equal(out[0].startedAt, at(2026, 12, 9, 22, 0));
});

test('a voided visit is excluded', () => {
  const v = voidVisit(visitOn('v1', '2026-12-09', 22, { t2: ['issue', 'Leak'] }), 'Duplicate entry', at(2026, 12, 9, 23, 0));
  assert.deepEqual(recentIssues([site], [v], TODAY, 7), []);
});

test('the first day of the window is included and the day before it is excluded', () => {
  const edge = visitOn('edge', '2026-12-04', 22, { t1: ['issue', 'Mat torn'] });
  const before = visitOn('before', '2026-12-03', 22, { t1: ['issue', 'Mat torn'] });
  const out = recentIssues([site], [edge, before], TODAY, 7);
  assert.deepEqual(out.map((i) => i.visitId), ['edge']);
});

test('today is included in the window', () => {
  const v = visitOn('today', TODAY, 9, { t3: ['issue', 'Out of soap'] });
  assert.deepEqual(recentIssues([site], [v], TODAY, 1).map((i) => i.visitId), ['today']);
});

test('newest visit first across two visits, then by result position', () => {
  const older = visitOn('older', '2026-12-05', 22, { t3: ['issue', 'a'], t1: ['issue', 'b'] });
  const newer = visitOn('newer', '2026-12-08', 22, { t2: ['issue', 'c'] });
  const out = recentIssues([site], [older, newer], TODAY, 7);
  assert.deepEqual(out.map((i) => i.visitId), ['newer', 'older', 'older']);
  assert.deepEqual(out.slice(1).map((i) => i.taskName), ['Vacuum mat', 'Restock soap']);
});

test('visits whose site is unknown are skipped', () => {
  const orphan = { ...visitOn('orphan', '2026-12-09', 22, { t2: ['issue', 'x'] }), siteId: 'gone' };
  assert.deepEqual(recentIssues([site], [orphan], TODAY, 7), []);
});

test('done and skipped results are not included', () => {
  const v = visitOn('v1', '2026-12-09', 22, { t1: ['done'], t2: ['skipped', 'no key'] });
  assert.deepEqual(recentIssues([site], [v], TODAY, 7), []);
});

test('days outside 1..366 or not an integer throw RangeError', () => {
  for (const days of [0, -1, 367, 1.5, Number.NaN]) {
    assert.throws(() => recentIssues([site], [], TODAY, days), RangeError);
  }
});
