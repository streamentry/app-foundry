import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { action, child, claim, fullData, incident, meeting } from './fixtures.mjs';

test('dates: strict keys, impossible days, add and difference', () => {
  assert.equal(d.assertDateKey('2026-12-05'), '2026-12-05');
  assert.throws(() => d.assertDateKey('2026-02-30'), /does not exist/);
  assert.throws(() => d.assertDateKey('12/05/2026'), /look like/);
  assert.throws(() => d.assertDateKey('1800-01-01'), /does not exist/);
  assert.equal(d.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(d.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(d.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(d.daysBetween('2026-12-05', '2026-12-12'), 7);
  assert.equal(d.daysBetween('2026-12-05', '2026-11-30'), -5);
  assert.equal(d.monthKey('2026-12-05'), '2026-12');
  assert.equal(d.dateKey(d.fromDateKey('2026-03-08')), '2026-03-08');
});

test('times: 24-hour HH:MM only', () => {
  assert.equal(d.assertTime('09:05'), '09:05');
  assert.throws(() => d.assertTime('24:00'), /Times must/);
  assert.throws(() => d.assertTime('9:05'), /Times must/);
  assert.throws(() => d.assertTime('12:60'), /Times must/);
  assert.equal(d.timeKey(d.fromTimeKey('07:45')), '07:45');
});

test('money parsing is strict and exact', () => {
  assert.equal(d.parseMoney('125'), 12500);
  assert.equal(d.parseMoney('1,250.50'), 125050);
  assert.equal(d.parseMoney('0.07'), 7);
  assert.equal(d.parseMoney('19.9'), 1990);
  assert.equal(d.parseMoney('  '), null);
  for (const bad of ['-5', '1.234', 'abc', '1,25', '12.5.1', '$5']) assert.throws(() => d.parseMoney(bad), /Enter an amount/, bad);
  assert.throws(() => d.parseMoney('999999999999'), /too large/);
});

test('money parsing follows a comma-decimal device', () => {
  assert.equal(d.parseMoney('125,50', ','), 12550);
  assert.equal(d.parseMoney('1.250,5', ','), 125050);
  assert.equal(d.parseMoney('1.250', ','), 125000);
  assert.equal(d.formatMinorForEdit(125000, ','), '1250,00');
  assert.equal(d.formatMinorForEdit(125000, '.'), '1250.00');
});

test('money formatting keeps cents exact', () => {
  assert.equal(d.plainMinor(123456), '1234.56');
  assert.equal(d.plainMinor(5), '0.05');
  assert.equal(d.formatMinor(123456), '1,234.56');
  assert.equal(d.formatCurrency(12345, 'USD', 'en-US'), '$123.45');
  assert.equal(d.formatCurrency(100, 'NOPE', 'en-US'), 'NOPE 1.00');
});

test('cleanText trims, caps and rejects control characters', () => {
  assert.equal(d.cleanText('  hi  ', 'T'), 'hi');
  assert.throws(() => d.cleanText('', 'Thing', { required: true }), /Thing is required/);
  assert.throws(() => d.cleanText('x'.repeat(121), 'T'), /too long/);
  assert.throws(() => d.cleanText('a\u0000b', 'T'), /cannot be stored/);
  assert.equal(d.cleanText('line\nbreak', 'T'), 'line\nbreak');
});

test('child names are short and required', () => {
  assert.deepEqual(d.makeChild(child), child);
  assert.throws(() => d.makeChild({ id: 'x', name: ' ' }), /required/);
  assert.throws(() => d.makeChild({ id: 'x', name: 'N'.repeat(41) }), /too long/);
  assert.throws(() => d.makeChild({ id: 'bad id', name: 'Sam' }), /not valid/);
});

test('settings only accept the listed two-decimal currencies', () => {
  assert.equal(d.makeSettings({ currency: 'GBP', setupDone: true }).currency, 'GBP');
  assert.throws(() => d.makeSettings({ currency: 'JPY', setupDone: true }), /Currency/);
  assert.throws(() => d.makeSettings({ currency: 'USD', setupDone: 1 }), /not valid/);
});

test('attendees: one entry per role', () => {
  assert.throws(() => d.makeAttendees([{ role: 'teacher', name: '' }, { role: 'teacher', name: 'B' }]), /once/);
  assert.throws(() => d.makeAttendees([{ role: 'parent', name: '' }]), /role/);
});

test('action item invariants tie status to dates and reasons', () => {
  assert.throws(() => d.makeActionItem(action({ status: 'done' })), /needs its date/);
  assert.throws(() => d.makeActionItem(action({ resolvedOn: '2026-12-01' })), /open action/);
  assert.throws(() => d.makeActionItem(action({ status: 'dropped', resolvedOn: '2026-12-01' })), /needs a reason/);
  assert.throws(() => d.makeActionItem(action({ status: 'done', resolvedOn: '2026-12-01', dropReason: 'x' })), /no drop reason/);
  assert.throws(() => d.makeActionItem(action({ text: ' ' })), /required/);
  assert.throws(() => d.makeActionItem(action({ ownerRole: 'lawyer' })), /Owner/);
  assert.throws(() => d.makeActionItem(action({ dueOn: '2026-13-01' })), /due date/i);
});

test('meetings own their action items', () => {
  assert.throws(() => d.makeMeeting(meeting({ actions: [action({ meetingId: 'other' })] })), /another meeting/);
  assert.throws(() => d.makeMeeting(meeting({ actions: [action(), action()] })), /different ids/);
  assert.throws(() => d.makeMeeting(meeting({ type: 'court' })), /Meeting type/);
  assert.throws(() => d.makeMeeting(meeting({ notes: 'n'.repeat(4001) })), /too long/);
  assert.equal(d.makeMeeting(meeting()).actions.length, 2);
});

test('incident invariants', () => {
  assert.throws(() => d.makeIncident(incident({ status: 'closed' })), /closed date/);
  assert.throws(() => d.makeIncident(incident({ closedOn: '2026-12-04' })), /Only a closed/);
  assert.throws(() => d.makeIncident(incident({ status: 'followUp' })), /follow-up marked/);
  assert.throws(() => d.makeIncident(incident({ time: '25:00' })), /Times/);
  assert.throws(() => d.makeIncident(incident({ what: '' })), /required/);
  assert.throws(() => d.makeIncident(incident({ reportedBy: 'parent' })), /Reported by/);
});

test('claim invariants', () => {
  assert.throws(() => d.makeClaim(claim({ chargedMinor: 0 })), /out of range/);
  assert.throws(() => d.makeClaim(claim({ chargedMinor: 10.5 })), /out of range/);
  assert.throws(() => d.makeClaim(claim({ provider: '' })), /required/);
  assert.throws(() => d.makeClaim(claim({ status: 'submitted' })), /submitted date/);
  assert.throws(() => d.makeClaim(claim({ reimbursedMinor: 5 })), /not submitted/);
  assert.throws(() => d.makeClaim(claim({ status: 'closed' })), /date and a reason/);
  assert.throws(() => d.makeClaim(claim({ closeReason: 'x' })), /Only a closed/);
  assert.throws(() => d.makeClaim(claim({ status: 'reimbursed', submittedOn: '2026-11-25', attempts: 1, reimbursedMinor: 5, outcomeOn: '2026-12-01' })), /paid in full/);
  assert.throws(() => d.makeClaim(claim({ status: 'partly', submittedOn: '2026-11-25', attempts: 1, reimbursedMinor: 0, outcomeOn: '2026-12-01' })), /paid in part/);
  assert.throws(() => d.makeClaim(claim({ status: 'resubmitted', submittedOn: '2026-11-25', attempts: 1 })), /twice/);
  assert.throws(() => d.makeClaim(claim({ submittedOn: '2026-11-01', status: 'submitted', attempts: 1 })), /before the service/);
  assert.throws(() => d.makeClaim(claim({ followUpOn: 'soon' })), /Follow-up date/);
});

test('incident closed date cannot precede the incident, and future dates are rejected when today is known', () => {
  assert.throws(() => d.makeIncident(incident({ status: 'closed', closedOn: '2026-12-02' })), /before it happened/);
  assert.ok(d.makeIncident(incident({ status: 'closed', closedOn: '2026-12-03' })));
  assert.throws(() => d.makeIncident(incident({ date: '2026-12-09' }), '2026-12-05'), /future/);
  assert.throws(() => d.makeIncident(incident({ status: 'closed', closedOn: '2026-12-09' }), '2026-12-05'), /future/);
  assert.ok(d.makeIncident(incident({ date: '2026-12-05' }), '2026-12-05'));
});

test('restore rejects an incident closed before it happened or dated in the future', () => {
  const base = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date('2026-12-05T00:00:00Z'))));
  const restore = (edit, today) => { const b = structuredClone(base); edit(b); return d.parseBackup(JSON.stringify(b), today); };
  assert.throws(() => restore((b) => { Object.assign(b.incidents[0], { status: 'closed', closedOn: '2026-12-01' }); }), /before it happened/);
  assert.throws(() => restore((b) => { b.incidents[0].date = '2027-01-01'; }, '2026-12-05'), /future/);
  assert.ok(restore(() => undefined, '2026-12-05'));
});
