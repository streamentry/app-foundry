import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dayState, expectedDates, finishVisit, missedDays, setTaskResult, siteToday, startVisit, todayProgress, voidVisit,
} from '../src/domain/index.ts';
import { at, sampleChecklist, sampleSite } from './helpers.mjs';

// Site expects Mon-Fri, starts Monday 2026-11-30. 2026-12-04 is a Friday.
const { areas, tasks } = sampleChecklist();
function visitOn(id, y, m, d, patch = {}) {
  const v = startVisit({ id, siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(y, m, d, 22, 0) });
  return { ...v, ...patch };
}
const closed = (v) => finishVisit(v, v.startedAt + 3_600_000, v.startedAt + 3_600_000);

test('expectedDates only counts expected weekdays from the start date up to today', () => {
  const s = sampleSite();
  assert.deepEqual(expectedDates(s, '2026-11-01', '2026-12-31', '2026-12-04'),
    ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  assert.deepEqual(expectedDates(s, '2026-12-05', '2026-12-06', '2026-12-06'), []);
});

test('missedDays: expected days with no visit, today never missed', () => {
  const s = sampleSite();
  const visits = [closed(visitOn('a', 2026, 11, 30)), closed(visitOn('b', 2026, 12, 2))];
  assert.deepEqual(missedDays(s, visits, '2026-11-01', '2026-12-31', '2026-12-04'), ['2026-12-01', '2026-12-03']);
});

test('missedDays ignores dates before the site start and other sites visits', () => {
  const s = sampleSite({ startDate: '2026-12-02' });
  const foreign = { ...closed(visitOn('x', 2026, 12, 2)), siteId: 'other' };
  assert.deepEqual(missedDays(s, [foreign], '2026-11-01', '2026-12-31', '2026-12-04'), ['2026-12-02', '2026-12-03']);
});

test('a void visit does not cover a day, an open visit does', () => {
  const s = sampleSite();
  const voided = voidVisit(closed(visitOn('a', 2026, 12, 2)), 'Wrong site', at(2026, 12, 3));
  const open = visitOn('b', 2026, 12, 1);
  const out = missedDays(s, [voided, open], '2026-11-30', '2026-12-03', '2026-12-04');
  assert.deepEqual(out, ['2026-11-30', '2026-12-02', '2026-12-03']);
});

test('missed days follow the weekday mask: a weekend-only site', () => {
  const s = sampleSite({ weekdays: 0b1000001, startDate: '2026-11-01' }); // Sat + Sun
  assert.deepEqual(missedDays(s, [], '2026-11-28', '2026-12-06', '2026-12-06'), ['2026-11-28', '2026-11-29', '2026-12-05']);
});

test('a site that expects no weekdays never misses', () => {
  assert.deepEqual(missedDays(sampleSite({ weekdays: 0 }), [], '2026-11-01', '2026-12-31', '2026-12-31'), []);
});

test('dayState covers expected, in progress, unfinished, done, done with issues, missed, not expected', () => {
  const s = sampleSite();
  const now = at(2026, 12, 4, 23, 0);
  assert.equal(dayState(s, [], '2026-12-04', '2026-12-04', now), 'expected');
  assert.equal(dayState(s, [], '2026-12-03', '2026-12-04', now), 'missed');
  assert.equal(dayState(s, [], '2026-12-05', '2026-12-05', now), 'notExpected');
  assert.equal(dayState(s, [], '2026-11-27', '2026-12-04', now), 'notExpected', 'before the start date');
  assert.equal(dayState(s, [visitOn('o', 2026, 12, 4)], '2026-12-04', '2026-12-04', now), 'inProgress');
  assert.equal(dayState(s, [visitOn('u', 2026, 12, 2)], '2026-12-02', '2026-12-04', now), 'unfinished');
  assert.equal(dayState(s, [closed(visitOn('d', 2026, 12, 4))], '2026-12-04', '2026-12-04', now), 'done');
  const issue = closed(setTaskResult(visitOn('i', 2026, 12, 4), 't1', 'issue', { note: 'Door sticks' }));
  assert.equal(dayState(s, [issue], '2026-12-04', '2026-12-04', now), 'doneWithIssues');
});

test('a visit on a non-expected day shows its own state', () => {
  const s = sampleSite();
  const sat = closed(visitOn('sat', 2026, 12, 5));
  assert.equal(dayState(s, [sat], '2026-12-05', '2026-12-05', at(2026, 12, 5, 23)), 'done');
});

test('siteToday reports recent missed days and the last visit date', () => {
  const s = sampleSite();
  const visits = [closed(visitOn('a', 2026, 12, 2))];
  const t = siteToday(s, visits, '2026-12-04', at(2026, 12, 4, 9));
  assert.equal(t.state, 'expected');
  assert.deepEqual(t.recentMissed, ['2026-11-30', '2026-12-01', '2026-12-03']);
  assert.equal(t.lastVisitDate, '2026-12-02');
  assert.equal(siteToday(s, [], '2026-12-04', 0).lastVisitDate, null);
});

test('todayProgress counts done out of expected, skipping not-expected sites', () => {
  assert.deepEqual(todayProgress(['done', 'doneWithIssues', 'expected', 'inProgress', 'notExpected']), { done: 2, total: 4 });
  assert.deepEqual(todayProgress([]), { done: 0, total: 0 });
  assert.deepEqual(todayProgress(['notExpected']), { done: 0, total: 0 });
});

import { historyEntries } from '../src/domain/index.ts';

test('historyEntries lists visits (void too) and missed days, newest first', () => {
  const s = sampleSite();
  const a = closed(visitOn('a', 2026, 12, 2));
  const voided = voidVisit(closed(visitOn('b', 2026, 12, 3)), 'Mistake', at(2026, 12, 3, 23));
  const out = historyEntries(s, [a, voided], '2026-12-04');
  assert.deepEqual(out.map((e) => `${e.kind}:${e.date}`), [
    'visit:2026-12-03', 'missed:2026-12-03', 'visit:2026-12-02', 'missed:2026-12-01', 'missed:2026-11-30',
  ]);
  assert.equal(out[0].visit.voidReason, 'Mistake');
});
