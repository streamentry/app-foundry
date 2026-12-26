import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recentDays, recentDaysLabel, summarizeDays } from '../src/domain/recentDays.ts';
import { finishVisit, setTaskResult, startVisit, voidVisit } from '../src/domain/index.ts';
import { at, sampleChecklist, sampleSite } from './helpers.mjs';

// Site expects Mon-Fri from Monday 2026-11-30. 2026-12-04 is a Friday; 2026-12-05 a Saturday.
const { areas, tasks } = sampleChecklist();
const closed = (id, y, m, d) => {
  const v = startVisit({ id, siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(y, m, d, 22, 0) });
  return finishVisit(v, v.startedAt + 3_600_000, v.startedAt + 3_600_000);
};
const stateOn = (days, date) => days.find((d) => d.date === date).state;

test('recentDays returns count dates ascending, ending today', () => {
  const days = recentDays(sampleSite(), [], '2026-12-04', at(2026, 12, 4, 9), 28);
  assert.equal(days.length, 28);
  assert.equal(days[27].date, '2026-12-04');
  assert.equal(days[0].date, '2026-11-07');
  for (let i = 1; i < days.length; i += 1) assert.ok(days[i - 1].date < days[i].date);
});

test('recentDays covers done, done with issues, missed, weekend, void, pre-start and today states', () => {
  const site = sampleSite({ startDate: '2026-12-01' });
  const done = closed('d', 2026, 12, 1);
  const issue = finishVisit(setTaskResult(startVisit({ id: 'i', siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(2026, 12, 2, 22) }), 't1', 'issue', { note: 'Door sticks' }), at(2026, 12, 3, 1), at(2026, 12, 3, 1));
  const visits = [done, issue, voidVisit(closed('v', 2026, 12, 3), 'Wrong site', at(2026, 12, 4, 8))];
  const days = recentDays(site, visits, '2026-12-04', at(2026, 12, 4, 9), 7);
  assert.equal(days.length, 7);
  assert.equal(stateOn(days, '2026-12-04'), 'expected', 'today without a visit is expected, not missed');
  assert.equal(stateOn(days, '2026-12-03'), 'missed', 'a voided visit does not cover its day');
  assert.equal(stateOn(days, '2026-12-02'), 'doneWithIssues');
  assert.equal(stateOn(days, '2026-12-01'), 'done');
  assert.equal(stateOn(days, '2026-11-30'), 'notExpected', 'before the start date');
  assert.equal(stateOn(days, '2026-11-28'), 'notExpected', 'before the start date');
  const weekend = recentDays(site, [closed('s', 2026, 12, 5)], '2026-12-06', at(2026, 12, 6, 9), 2);
  assert.equal(stateOn(weekend, '2026-12-05'), 'done');
  assert.equal(stateOn(weekend, '2026-12-06'), 'notExpected', 'weekend day with no visit');
});

test('recentDays marks done days', () => {
  const days = recentDays(sampleSite(), [closed('d', 2026, 12, 2)], '2026-12-04', at(2026, 12, 4, 9), 3);
  assert.equal(stateOn(days, '2026-12-02'), 'done');
});

test('summarizeDays counts done, issues, missed and expected', () => {
  const days = [
    { date: 'a', state: 'done' }, { date: 'b', state: 'done' }, { date: 'c', state: 'doneWithIssues' },
    { date: 'd', state: 'missed' }, { date: 'e', state: 'notExpected' }, { date: 'f', state: 'inProgress' },
    { date: 'g', state: 'unfinished' }, { date: 'h', state: 'expected' },
  ];
  assert.deepEqual(summarizeDays(days), { done: 2, withIssues: 1, missed: 1, expected: 7 });
  assert.deepEqual(summarizeDays([]), { done: 0, withIssues: 0, missed: 0, expected: 0 });
});

test('recentDaysLabel reads as a spoken summary', () => {
  const days = [
    ...Array.from({ length: 14 }, (_, i) => ({ date: `d${i}`, state: 'done' })),
    { date: 'x', state: 'doneWithIssues' }, { date: 'y', state: 'doneWithIssues' }, { date: 'm', state: 'missed' },
    ...Array.from({ length: 11 }, (_, i) => ({ date: `n${i}`, state: 'notExpected' })),
  ];
  assert.equal(recentDaysLabel(days), 'Last 4 weeks: 14 done, 2 with issues, 1 missed.');
});

test('recentDaysLabel: zero expected and the one-week span', () => {
  const none = Array.from({ length: 28 }, (_, i) => ({ date: `n${i}`, state: 'notExpected' }));
  assert.equal(recentDaysLabel(none), 'Last 4 weeks: no days expected.');
  const week = Array.from({ length: 7 }, (_, i) => ({ date: `w${i}`, state: 'done' }));
  assert.equal(recentDaysLabel(week), 'Last week: 7 done, 0 with issues, 0 missed.');
  assert.equal(recentDaysLabel(Array.from({ length: 7 }, (_, i) => ({ date: `z${i}`, state: 'notExpected' }))), 'Last week: no days expected.');
});

test('recentDays rejects counts outside 1..366', () => {
  assert.throws(() => recentDays(sampleSite(), [], '2026-12-04', 0, 0), RangeError);
  assert.throws(() => recentDays(sampleSite(), [], '2026-12-04', 0, 367), RangeError);
  assert.throws(() => recentDays(sampleSite(), [], '2026-12-04', 0, 1.5), RangeError);
  assert.equal(recentDays(sampleSite(), [], '2026-12-04', 0, 1).length, 1);
});
