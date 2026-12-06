import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, claim } from './fixtures.mjs';

test('meeting form builds a validated meeting and needs a date', () => {
  const m = d.parseMeetingForm({ date: '2026-12-01', type: 'iep', attendees: [{ role: 'teacher', name: ' Ms Lee ' }], notes: ' Goals ' }, 'm9', 'ch1');
  assert.equal(m.attendees[0].name, 'Ms Lee');
  assert.equal(m.notes, 'Goals');
  assert.deepEqual(m.actions, []);
  assert.throws(() => d.parseMeetingForm({ date: null, type: 'iep', attendees: [], notes: '' }, 'm9', 'ch1'), /meeting date/);
});

test('action form always produces an open item', () => {
  const a = d.parseActionForm({ text: ' Call the school ', owner: 'parent', due: '2026-12-12' }, 'a9', 'm1');
  assert.equal(a.status, 'open');
  assert.equal(a.text, 'Call the school');
  assert.equal(a.resolvedOn, null);
  assert.throws(() => d.parseActionForm({ text: 'x', owner: 'parent', due: null }, 'a9', 'm1'), /due date/);
});

const incidentForm = { date: '2026-12-03', time: '08:15', what: 'Skipped lunch', place: '', reportedBy: 'teacher', learnedVia: 'email', followUpNeeded: false, followUpNote: '' };

test('incident form starts logged, or in follow-up when switched on', () => {
  assert.equal(d.parseIncidentForm(incidentForm, 'i9', 'ch1').status, 'logged');
  assert.equal(d.parseIncidentForm({ ...incidentForm, followUpNeeded: true }, 'i9', 'ch1').status, 'followUp');
  assert.throws(() => d.parseIncidentForm({ ...incidentForm, date: null }, 'i9', 'ch1'), /incident date/);
});

const claimForm = { serviceOn: '2026-11-20', provider: ' Bright Speech ', service: 'Speech', charged: '120.00', paidOn: null, followUpOn: null };

test('claim form converts typed money to exact cents', () => {
  const c = d.parseClaimForm(claimForm, '.', 'c9', 'ch1');
  assert.equal(c.chargedMinor, 12000);
  assert.equal(c.status, 'unsubmitted');
  assert.equal(c.provider, 'Bright Speech');
  assert.equal(d.parseClaimForm({ ...claimForm, charged: '1.250,50' }, ',', 'c9', 'ch1').chargedMinor, 125050);
  assert.equal(d.parseClaimForm({ ...claimForm, charged: '0.10' }, '.', 'c9', 'ch1').chargedMinor, 10);
  assert.throws(() => d.parseClaimForm({ ...claimForm, charged: '' }, '.', 'c9', 'ch1'), /amount charged/);
  assert.throws(() => d.parseClaimForm({ ...claimForm, charged: '0' }, '.', 'c9', 'ch1'), /out of range/);
  assert.throws(() => d.parseClaimForm({ ...claimForm, charged: '-3' }, '.', 'c9', 'ch1'), /Enter an amount/);
  assert.throws(() => d.parseClaimForm({ ...claimForm, serviceOn: null }, '.', 'c9', 'ch1'), /service date/);
});

test('editing a claim keeps its status and locks the charge after reimbursement', () => {
  const sub = d.submitClaim(d.makeClaim(claim()), '2026-11-25', TODAY);
  const edited = d.parseClaimForm({ ...claimForm, charged: '150.00', service: 'Speech x2' }, '.', 'c1', 'ch1', sub);
  assert.equal(edited.status, 'submitted');
  assert.equal(edited.chargedMinor, 15000);
  const partly = d.recordOutcome(sub, 5000, '2026-12-01', TODAY);
  assert.throws(() => d.parseClaimForm({ ...claimForm, charged: '150.00' }, '.', 'c1', 'ch1', partly), /locked/);
  assert.equal(d.parseClaimForm({ ...claimForm, charged: '120.00', service: 'Renamed' }, '.', 'c1', 'ch1', partly).reimbursedMinor, 5000);
});

test('outcome form rejects blank so a skipped field is never zero', () => {
  assert.equal(d.parseOutcomeForm('0', '.'), 0);
  assert.equal(d.parseOutcomeForm('80,25', ','), 8025);
  assert.throws(() => d.parseOutcomeForm('', '.'), /total reimbursed/);
  assert.throws(() => d.parseOutcomeForm('abc', '.'), /Enter an amount/);
});

test('child form', () => {
  assert.equal(d.parseChildForm(' Sam ', 'c1').name, 'Sam');
  assert.throws(() => d.parseChildForm('', 'c1'), /required/);
});
