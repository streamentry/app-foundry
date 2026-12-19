import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRecords } from '../src/demoData.ts';
import * as d from '../src/domain/index.ts';

const TODAY = '2026-12-17';

test('demo records: one child, set up, with a full binder', () => {
  const r = demoRecords(TODAY);
  assert.equal(r.children.length, 1);
  assert.equal(r.children[0].name, 'Maya');
  assert.equal(r.settings.setupDone, true);
  assert.ok(r.meetings.length >= 3);
  assert.ok(r.incidents.length >= 3);
  assert.ok(r.claims.length >= 4);
  assert.ok([r.children[0].id, ...r.meetings.map((m) => m.id), ...r.incidents.map((i) => i.id), ...r.claims.map((c) => c.id)].every((id) => id.startsWith('demo-')));
});

test('demo records: overdue, soon-due and done actions exist', () => {
  const actions = demoRecords(TODAY).meetings.flatMap((m) => m.actions);
  assert.ok(actions.some((a) => a.status === 'open' && a.dueOn < TODAY));
  assert.ok(actions.some((a) => a.status === 'open' && a.dueOn >= TODAY && d.daysBetween(TODAY, a.dueOn) <= 7));
  assert.ok(actions.some((a) => a.status === 'done'));
  assert.ok(actions.length >= 4 && actions.length <= 6 + 1);
});

test('demo records: statuses are varied', () => {
  const r = demoRecords(TODAY);
  assert.deepEqual(new Set(r.incidents.map((i) => i.status)), new Set(['logged', 'followUp', 'closed']));
  const claimStatuses = new Set(r.claims.map((c) => c.status));
  for (const s of ['unsubmitted', 'submitted', 'partly', 'reimbursed']) assert.ok(claimStatuses.has(s), s);
});

test('demo records: nothing is dated in the future except action due dates', () => {
  const r = demoRecords(TODAY);
  const dates = [
    ...r.meetings.flatMap((m) => [m.date, ...m.actions.map((a) => a.resolvedOn)]),
    ...r.incidents.flatMap((i) => [i.date, i.closedOn]),
    ...r.claims.flatMap((c) => [c.serviceOn, c.paidOn, c.submittedOn, c.outcomeOn, c.followUpOn, c.closedOn]),
  ].filter((v) => v !== null);
  assert.ok(dates.length > 0);
  for (const v of dates) assert.ok(v <= TODAY, `${v} is in the future`);
});

test('demo records pass the app validators and backup round trip', () => {
  const r = demoRecords(TODAY);
  r.meetings.forEach((m) => d.makeMeeting(m));
  r.incidents.forEach((i) => d.makeIncident(i, TODAY));
  r.claims.forEach((c) => d.makeClaim(c));
  d.makeChild(r.children[0]);
  d.makeSettings(r.settings);
  d.assertIntegrity(r);
  const backup = d.parseBackup(JSON.stringify(d.makeBackup(r, new Date(`${TODAY}T12:00:00Z`))), TODAY);
  assert.equal(backup.claims.length, r.claims.length);
});

test('demo records are deterministic for a given day and shift with it', () => {
  assert.deepEqual(demoRecords(TODAY), demoRecords(TODAY));
  assert.notDeepEqual(demoRecords(TODAY), demoRecords('2026-12-18'));
});
