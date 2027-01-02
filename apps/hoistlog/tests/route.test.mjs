import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyVisit, completedFrom, intervalText, countTasks, describeCounts, describeDue, dueTaskIds, makeBuilding, makeTask, makeVisit, monthlySummaries,
  nextDue, routeOrder, sortFindings, STATUS_WORD, summarizeUnit, taskCode, taskState, totalCounts, upcomingFirsts,
} from '../src/domain/index.ts';
import { buildings, findings, tasks, TODAY, units } from './fixtures.mjs';

test('next due is last done plus interval months, clamped to month end', () => {
  assert.equal(nextDue({ lastDone: '2026-01-31', intervalMonths: 1 }), '2026-02-28');
  assert.equal(nextDue({ lastDone: '2021-03-15', intervalMonths: 60 }), '2026-03-15');
  assert.equal(nextDue({ lastDone: null, intervalMonths: 1 }), null);
});

test('task status on 2026-12-05', () => {
  const at = (lastDone, intervalMonths = 1) => taskState({ lastDone, intervalMonths }, TODAY);
  assert.deepEqual(at('2026-11-04'), { status: 'overdue', nextDue: '2026-12-04', daysToDue: -1 });
  assert.deepEqual(at('2026-11-05'), { status: 'dueMonth', nextDue: '2026-12-05', daysToDue: 0 });
  assert.deepEqual(at('2026-11-20'), { status: 'dueMonth', nextDue: '2026-12-20', daysToDue: 15 });
  assert.deepEqual(at('2026-12-01'), { status: 'ok', nextDue: '2027-01-01', daysToDue: 27 });
  assert.deepEqual(at('2026-03-10', 12), { status: 'ok', nextDue: '2027-03-10', daysToDue: 95 });
  assert.deepEqual(at(null), { status: 'noDate', nextDue: null, daysToDue: null });
  assert.equal(STATUS_WORD.overdue, 'OVERDUE');
});

test('due wording', () => {
  assert.equal(describeDue(taskState({ lastDone: '2026-10-15', intervalMonths: 1 }, TODAY)), 'Overdue by 20 days (due 2026-11-15)');
  assert.equal(describeDue(taskState({ lastDone: '2026-11-04', intervalMonths: 1 }, TODAY)), 'Overdue by 1 day (due 2026-12-04)');
  assert.equal(describeDue(taskState({ lastDone: '2026-11-05', intervalMonths: 1 }, TODAY)), 'Due today (2026-12-05)');
  assert.equal(describeDue(taskState({ lastDone: '2026-11-06', intervalMonths: 1 }, TODAY)), 'Due tomorrow (2026-12-06)');
  assert.equal(describeDue(taskState({ lastDone: '2026-11-20', intervalMonths: 1 }, TODAY)), 'Due 2026-12-20, in 15 days');
  assert.equal(describeDue(taskState({ lastDone: null, intervalMonths: 1 }, TODAY)), 'No last-done date recorded');
});

test('task codes are initials', () => {
  assert.equal(taskCode('Monthly maintenance visit'), 'MMV');
  assert.equal(taskCode('Hydraulic oil/leak check'), 'HOLC');
  assert.equal(taskCode('Annual test'), 'AT');
  assert.equal(taskCode('Pit'), 'PIT');
  assert.equal(taskCode('***'), '—');
});

test('counts per unit and building match the hand-checked list', () => {
  const a1 = summarizeUnit(units[0], tasks, findings, TODAY);
  assert.deepEqual(a1.counts, { overdue: 1, dueMonth: 0, ok: 1, noDate: 0, openFindings: 1 });
  const route = routeOrder(buildings, units, tasks, findings, TODAY);
  assert.deepEqual(route.map((s) => s.building.id), ['bA', 'bB', 'bC']);
  assert.deepEqual(route[0].counts, { overdue: 2, dueMonth: 1, ok: 1, noDate: 0, openFindings: 1 });
  assert.deepEqual(route[1].counts, { overdue: 0, dueMonth: 1, ok: 0, noDate: 1, openFindings: 1 });
  assert.deepEqual(route[2].counts, { overdue: 0, dueMonth: 0, ok: 0, noDate: 0, openFindings: 0 });
  assert.deepEqual(totalCounts(route), { overdue: 2, dueMonth: 2, ok: 1, noDate: 1, openFindings: 2 });
  assert.deepEqual(countTasks([], [], TODAY), { overdue: 0, dueMonth: 0, ok: 0, noDate: 0, openFindings: 0 });
});

test('route ordering: overdue, then due, then open findings, then name', () => {
  const extra = [...buildings, makeBuilding({ id: 'bD', name: 'Aardvark Lofts', address: '', accessNotes: '' })];
  const order = routeOrder(extra, units, tasks, findings, TODAY).map((s) => s.building.id);
  assert.deepEqual(order, ['bA', 'bB', 'bD', 'bC']);
});

test('summary wording drops zero parts and handles singular', () => {
  const [a, b, c] = routeOrder(buildings, units, tasks, findings, TODAY);
  assert.equal(describeCounts(a.counts, a.units.length), '2 overdue · 1 due this month · 1 open finding');
  assert.equal(describeCounts(b.counts, b.units.length), '1 due this month · 1 open finding · 1 with no date');
  assert.equal(describeCounts(c.counts, c.units.length), 'No units yet');
  assert.equal(describeCounts({ overdue: 0, dueMonth: 0, ok: 3, noDate: 0, openFindings: 2 }), '2 open findings');
  assert.equal(describeCounts({ overdue: 0, dueMonth: 0, ok: 3, noDate: 0, openFindings: 0 }, 1), 'Nothing due this month');
  assert.equal(describeCounts({ overdue: 0, dueMonth: 0, ok: 0, noDate: 0, openFindings: 0 }, 1), 'No tasks yet');
});

test('findings sort: open by priority then age, closed last', () => {
  assert.deepEqual(sortFindings(findings).map((f) => f.id), ['f1', 'f2', 'f3']);
  assert.deepEqual(sortFindings([...findings].reverse()).map((f) => f.id), ['f1', 'f2', 'f3']);
});

test('a visit moves last done forward only, for its own unit, without mutating input', () => {
  const visit = makeVisit({
    id: 'vx', buildingId: 'bA', unitId: 'uA1', date: '2026-12-05', callback: false, notes: '',
    completed: [{ taskId: 't1', name: 'Monthly maintenance visit' }, { taskId: 't6', name: 'Pit inspection' }],
  });
  const after = applyVisit(tasks, visit);
  assert.equal(after.find((t) => t.id === 't1').lastDone, '2026-12-05');
  assert.equal(after.find((t) => t.id === 't6').lastDone, null);
  assert.equal(tasks.find((t) => t.id === 't1').lastDone, '2026-10-15');
  const older = applyVisit(tasks, { ...visit, date: '2026-10-01' });
  assert.equal(older.find((t) => t.id === 't1').lastDone, '2026-10-15');
  const fresh = makeTask({ id: 'tn', unitId: 'uA1', name: 'New', intervalMonths: 1, lastDone: null });
  assert.equal(applyVisit([fresh], { ...visit, completed: [{ taskId: 'tn', name: 'New' }] })[0].lastDone, '2026-12-05');
});

test('completedFrom keeps task names for the picked ids', () => {
  assert.deepEqual(completedFrom(tasks, ['t4', 't3']), [{ taskId: 't3', name: 'Monthly maintenance visit' }, { taskId: 't4', name: 'Door equipment check' }]);
});

test('upcoming firsts include today only on the 1st', () => {
  assert.deepEqual(upcomingFirsts('2026-12-05', 3), ['2027-01-01', '2027-02-01', '2027-03-01']);
  assert.deepEqual(upcomingFirsts('2026-12-01', 2), ['2026-12-01', '2027-01-01']);
  assert.deepEqual(upcomingFirsts('2026-12-31', 1), ['2027-01-01']);
});

test('monthly summary counts tasks due or overdue by month end plus open findings', () => {
  const extra = [...tasks, makeTask({ id: 't7', unitId: 'uA2', name: 'Extra', intervalMonths: 2, lastDone: '2026-12-10' })];
  const [jan, feb] = monthlySummaries(TODAY, extra, findings, 2);
  assert.equal(jan.on, '2027-01-01');
  assert.equal(jan.title, 'HoistLog: January route');
  assert.match(jan.body, /^4 tasks due or overdue by the end of January · 2 open findings\./);
  assert.match(feb.body, /^5 tasks due or overdue by the end of February · 2 open findings\./);
  const single = monthlySummaries(TODAY, [tasks[0]], [], 1)[0];
  assert.match(single.body, /^1 task due or overdue by the end of January · 0 open findings\./);
});

test('interval wording', () => {
  assert.equal(intervalText(1), 'Every month');
  assert.equal(intervalText(3), 'Every 3 months');
  assert.equal(intervalText(12), 'Every year');
  assert.equal(intervalText(60), 'Every 5 years');
  assert.equal(intervalText(18), 'Every 18 months');
});

test('due task ids are overdue and due-this-month tasks in input order', () => {
  assert.deepEqual(dueTaskIds(tasks, TODAY), ['t1', 't3', 't4', 't5']);
  assert.deepEqual(dueTaskIds([tasks[3], tasks[0], tasks[2]], TODAY), ['t4', 't1', 't3']);
});

test('due task ids exclude ok and no-date tasks', () => {
  const ids = dueTaskIds(tasks, TODAY);
  assert.equal(ids.includes('t2'), false);
  assert.equal(ids.includes('t6'), false);
});

test('due task ids are empty for no tasks', () => {
  assert.deepEqual(dueTaskIds([], TODAY), []);
});

test('due task ids do not mutate the input', () => {
  const input = [...tasks];
  const snapshot = structuredClone(input);
  dueTaskIds(input, TODAY);
  assert.deepEqual(input, snapshot);
  assert.equal(input.length, tasks.length);
});
