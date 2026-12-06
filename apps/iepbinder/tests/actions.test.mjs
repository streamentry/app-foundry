import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, action, incident, meeting, fullData } from './fixtures.mjs';

test('overdue means open and due before today in the local date', () => {
  assert.equal(d.isOverdue(action({ dueOn: '2026-12-04' }), TODAY), true);
  assert.equal(d.isOverdue(action({ dueOn: TODAY }), TODAY), false);
  assert.equal(d.isOverdue(action({ dueOn: '2026-12-04', status: 'done', resolvedOn: TODAY }), TODAY), false);
});

test('display state: overdue, due soon within 3 days, open, done, dropped', () => {
  assert.equal(d.actionDisplay(action({ dueOn: '2026-12-04' }), TODAY), 'overdue');
  assert.equal(d.actionDisplay(action({ dueOn: TODAY }), TODAY), 'dueSoon');
  assert.equal(d.actionDisplay(action({ dueOn: '2026-12-08' }), TODAY), 'dueSoon');
  assert.equal(d.actionDisplay(action({ dueOn: '2026-12-09' }), TODAY), 'open');
  assert.equal(d.actionDisplay(action({ status: 'done', resolvedOn: TODAY }), TODAY), 'done');
  assert.equal(d.actionDisplay(action({ status: 'dropped', resolvedOn: TODAY, dropReason: 'Moot' }), TODAY), 'dropped');
});

test('OPEN to DONE records the date and DONE is final', () => {
  const done = d.completeAction(action(), TODAY, TODAY);
  assert.equal(done.status, 'done');
  assert.equal(done.resolvedOn, TODAY);
  assert.throws(() => d.completeAction(done, TODAY, TODAY), /open action/);
  assert.throws(() => d.dropAction(done, 'Late', TODAY, TODAY), /open action/);
});

test('OPEN to DROPPED needs a reason', () => {
  const dropped = d.dropAction(action(), '  School changed plan ', TODAY, TODAY);
  assert.equal(dropped.status, 'dropped');
  assert.equal(dropped.dropReason, 'School changed plan');
  assert.throws(() => d.dropAction(action(), '   ', TODAY, TODAY), /required/);
  assert.throws(() => d.completeAction(dropped, TODAY, TODAY), /open action/);
});

test('finishing an action in the future is rejected', () => {
  assert.throws(() => d.completeAction(action(), '2026-12-06', TODAY), /future/);
});

test('open actions are per child, soonest first', () => {
  const m1 = d.makeMeeting(meeting());
  const m2 = d.makeMeeting(meeting({ id: 'm2', childId: 'ch2', actions: [action({ id: 'b1', meetingId: 'm2', dueOn: '2026-12-01' })] }));
  const list = d.openActions([m1, m2], 'ch1');
  assert.deepEqual(list.map((o) => o.action.id), ['a2', 'a1']);
  assert.equal(d.openCount(m1), 2);
  assert.equal(d.overdueCount(m1, TODAY), 1);
  assert.equal(d.defaultDueDate(TODAY), '2026-12-12');
});

test('cover sheet figures', () => {
  const data = fullData();
  const records = {
    ...data,
    incidents: [
      ...data.incidents,
      d.makeIncident(incident({ id: 'i3', date: '2026-11-30' })),
      d.makeIncident(incident({ id: 'i4', date: '2026-12-04' })),
    ],
  };
  const o = d.overview(records, 'ch1', TODAY);
  assert.equal(o.actionsDue, 2);
  assert.equal(o.overdue, 1);
  assert.equal(o.claimsOpenMinor, 12000);
  assert.equal(o.claimsOpenCount, 1);
  assert.equal(o.incidentsThisMonth, 2);
  assert.deepEqual(o.dueNext.map((n) => n.action.id), ['a2', 'a1']);
  assert.equal(d.overview(records, 'ch2', TODAY).actionsDue, 0);
});

test('an action due after the window is not counted as due', () => {
  const far = d.makeMeeting(meeting({ actions: [action({ dueOn: '2026-12-13' }), action({ id: 'a2', dueOn: '2026-12-12' })] }));
  const o = d.overview({ settings: { currency: 'USD', setupDone: true }, children: [{ id: 'ch1', name: 'Sam' }], meetings: [far], incidents: [], claims: [] }, 'ch1', TODAY);
  assert.equal(o.actionsDue, 1);
});

test('incident machine: logged, follow-up, closed', () => {
  const i = d.makeIncident(incident());
  const f = d.transitionIncident(i, 'followUp', TODAY);
  assert.equal(f.status, 'followUp');
  assert.equal(f.followUpNeeded, true);
  const c = d.transitionIncident(f, 'closed', TODAY);
  assert.equal(c.status, 'closed');
  assert.equal(c.closedOn, TODAY);
  assert.equal(d.transitionIncident(i, 'closed', TODAY).status, 'closed');
  assert.throws(() => d.transitionIncident(c, 'followUp', TODAY), /cannot move/);
  assert.throws(() => d.transitionIncident(f, 'logged', TODAY), /cannot move/);
  assert.throws(() => d.transitionIncident(i, 'closed', '2026-12-01'), /before it happened/);
  assert.equal(d.initialIncidentStatus(true), 'followUp');
  assert.equal(d.initialIncidentStatus(false), 'logged');
});

test('editing an incident keeps its stored status, and turning follow-up on moves it along', () => {
  const stored = d.makeIncident(incident());
  const same = d.applyIncidentEdit(stored, { ...stored, what: 'Fell near the swings', status: 'closed' }, TODAY);
  assert.equal(same.status, 'logged');
  assert.equal(same.what, 'Fell near the swings');
  const moved = d.applyIncidentEdit(stored, { ...stored, followUpNeeded: true, followUpNote: 'Ask nurse' }, TODAY);
  assert.equal(moved.status, 'followUp');
  assert.equal(moved.followUpNote, 'Ask nurse');
});

test('revising an open action changes wording, owner and due date only', () => {
  const r = d.reviseAction(action(), { text: ' Send both reports ', ownerRole: 'caseManager', dueOn: '2026-12-20' });
  assert.equal(r.text, 'Send both reports');
  assert.equal(r.ownerRole, 'caseManager');
  assert.equal(r.dueOn, '2026-12-20');
  assert.equal(r.status, 'open');
  assert.throws(() => d.reviseAction(d.completeAction(action(), TODAY, TODAY), { text: 'x', ownerRole: 'parent', dueOn: TODAY }), /open action/);
  assert.throws(() => d.reviseAction(action(), { text: '', ownerRole: 'parent', dueOn: TODAY }), /required/);
});

test('switching follow-up off on a follow-up incident asks you to close it instead', () => {
  const stored = d.transitionIncident(d.makeIncident(incident()), 'followUp', TODAY);
  assert.throws(() => d.applyIncidentEdit(stored, { ...stored, followUpNeeded: false }, TODAY), /Close the incident/);
});
