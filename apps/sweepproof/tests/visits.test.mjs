import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addAddendum, finishVisit, isOpen, markPendingDone, minutesBetween, setTaskResult, startVisit, updateVisitText, visitCounts, visitStatus,
  voidVisit,
  UNFINISHED_AFTER_MS,
} from '../src/domain/index.ts';
import { at, sampleChecklist } from './helpers.mjs';

const NOW = at(2026, 12, 2, 22, 0);
function fresh() {
  const { areas, tasks } = sampleChecklist();
  return startVisit({ id: 'v1', siteId: 'site1', areas, tasks, cleaner: ' Sam ', now: NOW });
}

test('startVisit snapshots the checklist in order, all pending', () => {
  const v = fresh();
  assert.equal(v.date, '2026-12-02');
  assert.equal(v.cleaner, 'Sam');
  assert.deepEqual(v.results.map((r) => r.taskId), ['t1', 't2', 't3']);
  assert.deepEqual(v.results.map((r) => r.areaName), ['Entry', 'Restrooms', 'Restrooms']);
  assert.ok(v.results.every((r) => r.state === 'pending' && r.skipReason === null && r.note === ''));
  assert.deepEqual(visitCounts(v), { done: 0, skipped: 0, issues: 0, pending: 3, total: 3 });
  assert.equal(isOpen(v), true);
});

test('a visit with no checklist can still start', () => {
  const v = startVisit({ id: 'v2', siteId: 'site1', areas: [], tasks: [], cleaner: '', now: NOW });
  assert.equal(v.results.length, 0);
});

test('setTaskResult: done, skipped with reason, issue with note', () => {
  let v = fresh();
  const original = v;
  v = setTaskResult(v, 't1', 'done');
  v = setTaskResult(v, 't2', 'skipped', { skipReason: 'supplies' });
  v = setTaskResult(v, 't3', 'issue', { note: ' Leak under sink ' });
  assert.deepEqual(visitCounts(v), { done: 1, skipped: 1, issues: 1, pending: 0, total: 3 });
  assert.equal(v.results[1].skipReason, 'supplies');
  assert.equal(v.results[2].note, 'Leak under sink');
  assert.equal(original.results[0].state, 'pending', 'input is not mutated');
});

test('setTaskResult rejects a skip without reason, an issue without note, unknown tasks', () => {
  const v = fresh();
  assert.throws(() => setTaskResult(v, 't1', 'skipped'), /reason/);
  assert.throws(() => setTaskResult(v, 't1', 'skipped', { skipReason: 'bogus' }), /reason/);
  assert.throws(() => setTaskResult(v, 't1', 'issue', { note: '  ' }), /required/);
  assert.throws(() => setTaskResult(v, 'nope', 'done'), /not part/);
  assert.throws(() => setTaskResult(v, 't1', 'issue', { note: 'x'.repeat(201) }), /too long/);
});

test('changing a result away from skipped or issue clears the reason and note', () => {
  let v = fresh();
  v = setTaskResult(v, 't1', 'skipped', { skipReason: 'time', note: 'late' });
  v = setTaskResult(v, 't1', 'done');
  assert.equal(v.results[0].skipReason, null);
  assert.equal(v.results[0].note, '');
  v = setTaskResult(v, 't1', 'pending');
  assert.equal(v.results[0].state, 'pending');
});

test('minutesBetween rounds half up to whole minutes', () => {
  const s = at(2026, 12, 2, 22, 0);
  assert.equal(minutesBetween(s, at(2026, 12, 2, 23, 30, 29)), 90);
  assert.equal(minutesBetween(s, at(2026, 12, 2, 23, 30, 30)), 91);
  assert.equal(minutesBetween(s, s), 0);
});

test('finishVisit writes end time and duration and closes the visit', () => {
  const v = fresh();
  const end = at(2026, 12, 2, 23, 45);
  const done = finishVisit(v, end, end);
  assert.equal(done.endedAt, end);
  assert.equal(done.durationMinutes, 105);
  assert.equal(isOpen(done), false);
  assert.equal(v.endedAt, null, 'input not mutated');
});

test('finishVisit validates the end time and refuses a second close', () => {
  const v = fresh();
  assert.throws(() => finishVisit(v, NOW - 1, NOW + 1000), /before/);
  assert.throws(() => finishVisit(v, NOW + 5000, NOW), /future/);
  assert.throws(() => finishVisit(v, 1.5, NOW), RangeError);
  const closed = finishVisit(v, NOW + 60_000, NOW + 60_000);
  assert.throws(() => finishVisit(closed, NOW + 120_000, NOW + 120_000), /closed/);
});

test('a closed visit rejects result and text edits but accepts addenda', () => {
  const closed = finishVisit(setTaskResult(fresh(), 't1', 'done'), NOW + 3_600_000, NOW + 3_600_000);
  assert.throws(() => setTaskResult(closed, 't1', 'issue', { note: 'x' }), /addendum/i);
  assert.throws(() => updateVisitText(closed, { notes: 'late edit' }), /closed/);
  const corrected = addAddendum(closed, 'ad1', ' Sinks were also wiped ', NOW + 7_200_000);
  assert.equal(corrected.addenda.length, 1);
  assert.equal(corrected.addenda[0].text, 'Sinks were also wiped');
  assert.equal(corrected.addenda[0].visitId, 'v1');
  assert.equal(corrected.results[0].state, 'done', 'original result untouched');
  assert.equal(closed.addenda.length, 0);
});

test('addendum rules: closed only, text required, none on void', () => {
  const open = fresh();
  assert.throws(() => addAddendum(open, 'ad1', 'x', NOW), /Finish/);
  const closed = finishVisit(open, NOW + 60_000, NOW + 60_000);
  assert.throws(() => addAddendum(closed, 'ad1', '   ', NOW), /required/);
  const voided = voidVisit(closed, 'Wrong site', NOW + 90_000);
  assert.throws(() => addAddendum(voided, 'ad2', 'x', NOW), /void/);
});

test('voidVisit needs a reason, keeps the record and cannot repeat', () => {
  const v = fresh();
  assert.throws(() => voidVisit(v, '  ', NOW), /required/);
  const voided = voidVisit(v, ' Started by mistake ', NOW + 1000);
  assert.equal(voided.voidReason, 'Started by mistake');
  assert.equal(voided.voidedAt, NOW + 1000);
  assert.equal(voided.results.length, 3);
  assert.equal(visitStatus(voided, NOW + 2000), 'void');
  assert.throws(() => voidVisit(voided, 'again', NOW), /already/);
  assert.throws(() => setTaskResult(voided, 't1', 'done'), /voided/);
});

test('visitStatus: in progress, unfinished after 24h, done, done with issues', () => {
  const v = fresh();
  assert.equal(visitStatus(v, NOW + 1000), 'inProgress');
  assert.equal(visitStatus(v, NOW + UNFINISHED_AFTER_MS), 'inProgress');
  assert.equal(visitStatus(v, NOW + UNFINISHED_AFTER_MS + 1), 'unfinished');
  const clean = finishVisit(setTaskResult(v, 't1', 'done'), NOW + 60_000, NOW + 60_000);
  assert.equal(visitStatus(clean, NOW + 70_000), 'done');
  const issue = finishVisit(setTaskResult(v, 't1', 'issue', { note: 'broken' }), NOW + 60_000, NOW + 60_000);
  assert.equal(visitStatus(issue, NOW + 70_000), 'doneWithIssues');
});

test('an unfinished visit closes with an edited end time', () => {
  const v = fresh();
  const later = NOW + 3 * UNFINISHED_AFTER_MS;
  assert.equal(visitStatus(v, later), 'unfinished');
  const closed = finishVisit(v, NOW + 2 * 3_600_000, later);
  assert.equal(closed.durationMinutes, 120);
  assert.equal(visitStatus(closed, later), 'done');
});

test('updateVisitText edits cleaner and notes while open', () => {
  const v = updateVisitText(fresh(), { notes: ' Alarm code changed ' });
  assert.equal(v.notes, 'Alarm code changed');
  assert.equal(v.cleaner, 'Sam');
  assert.throws(() => updateVisitText(v, { notes: 'x'.repeat(2001) }), /too long/);
});

import { groupResultsByArea } from '../src/domain/index.ts';

test('markPendingDone marks only pending results and reports what changed', () => {
  let v = setTaskResult(fresh(), 't2', 'skipped', { skipReason: 'time' });
  v = setTaskResult(v, 't3', 'issue', { note: 'Broken lock' });
  const { visit, changed } = markPendingDone(v, ['t1', 't2', 't3']);
  assert.deepEqual(changed, ['t1']);
  assert.deepEqual(visit.results.map((r) => r.state), ['done', 'skipped', 'issue']);
  assert.equal(visit.results[1].skipReason, 'time');
  assert.equal(visit.results[2].note, 'Broken lock');
  assert.equal(v.results[0].state, 'pending', 'input is not mutated');
});

test('markPendingDone skips tasks already done and reports only real changes', () => {
  const v = setTaskResult(fresh(), 't1', 'done');
  const { visit, changed } = markPendingDone(v, ['t1', 't2']);
  assert.deepEqual(changed, ['t2']);
  assert.equal(visitCounts(visit).done, 2);
  const again = markPendingDone(visit, ['t1', 't2']);
  assert.deepEqual(again.changed, []);
});

test('markPendingDone refuses a closed or voided visit', () => {
  const closed = finishVisit(fresh(), NOW + 60_000, NOW + 60_000);
  assert.throws(() => markPendingDone(closed, ['t1']), /closed/);
  const voided = voidVisit(fresh(), 'Wrong site', NOW + 1000);
  assert.throws(() => markPendingDone(voided, ['t1']), /voided/);
});

test('markPendingDone refuses an unknown task id and changes nothing', () => {
  const v = fresh();
  assert.throws(() => markPendingDone(v, ['t1', 'nope']), /not part/);
  assert.equal(v.results[0].state, 'pending');
});

test('groupResultsByArea keeps checklist order and counts done per area', () => {
  const v = setTaskResult(setTaskResult(fresh(), 't1', 'done'), 't2', 'done');
  const groups = groupResultsByArea(v);
  assert.deepEqual(groups.map((g) => [g.areaName, g.results.length, g.done]), [['Entry', 1, 1], ['Restrooms', 2, 1]]);
  assert.deepEqual(groupResultsByArea({ ...v, results: [] }), []);
});
