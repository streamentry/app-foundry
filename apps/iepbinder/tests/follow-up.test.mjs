import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, child, child2, claim, incident, settings } from './fixtures.mjs';

const submitted = (over = {}) => claim({ status: 'submitted', submittedOn: '2026-11-25', attempts: 1, ...over });

test('a follow-up is due on or after its date while the claim is open', () => {
  assert.equal(d.followUpDue(d.makeClaim(submitted({ followUpOn: TODAY })), TODAY), true);
  assert.equal(d.followUpDue(d.makeClaim(submitted({ followUpOn: '2026-11-30' })), TODAY), true);
});

test('a follow-up is not due for a future date, no date, a paid claim or a closed claim', () => {
  assert.equal(d.followUpDue(d.makeClaim(submitted({ followUpOn: '2026-12-06' })), TODAY), false);
  assert.equal(d.followUpDue(d.makeClaim(submitted({ followUpOn: null })), TODAY), false);
  const paid = d.makeClaim(submitted({ followUpOn: '2026-11-30', status: 'reimbursed', reimbursedMinor: 12000, outcomeOn: '2026-12-01' }));
  assert.equal(d.followUpDue(paid, TODAY), false);
  const closed = d.makeClaim(claim({ followUpOn: '2026-11-30', status: 'closed', closedOn: '2026-12-01', closeReason: 'Dropped' }));
  assert.equal(d.followUpDue(closed, TODAY), false);
});

test('followUpDue rejects an invalid today', () => {
  assert.throws(() => d.followUpDue(d.makeClaim(submitted({ followUpOn: TODAY })), 'not-a-date'));
});

test('overview counts follow-ups for this child only', () => {
  const records = {
    settings,
    children: [child, child2],
    meetings: [],
    incidents: [
      d.makeIncident(incident({ id: 'i1', status: 'followUp', followUpNeeded: true })),
      d.makeIncident(incident({ id: 'i2', childId: 'ch2', status: 'followUp', followUpNeeded: true })),
      d.makeIncident(incident({ id: 'i3', status: 'logged' })),
      d.makeIncident(incident({ id: 'i4', status: 'closed', closedOn: '2026-12-04' })),
    ],
    claims: [
      d.makeClaim(submitted({ id: 'c1', followUpOn: TODAY })),
      d.makeClaim(submitted({ id: 'c2', childId: 'ch2', followUpOn: TODAY })),
      d.makeClaim(submitted({ id: 'c3', followUpOn: '2026-12-09' })),
      d.makeClaim(submitted({ id: 'c4', followUpOn: '2026-11-30', status: 'reimbursed', reimbursedMinor: 12000, outcomeOn: '2026-12-01' })),
    ],
  };
  const f = d.overview(records, 'ch1', TODAY);
  assert.equal(f.claimsToFollowUp, 1);
  assert.equal(f.incidentsFollowUp, 1);
  const other = d.overview(records, 'ch2', TODAY);
  assert.equal(other.claimsToFollowUp, 1);
  assert.equal(other.incidentsFollowUp, 1);
});

test('overview reports zero follow-ups when none are due', () => {
  const records = {
    settings, children: [child], meetings: [], incidents: [d.makeIncident(incident())], claims: [d.makeClaim(submitted({ followUpOn: '2026-12-20' }))],
  };
  const f = d.overview(records, 'ch1', TODAY);
  assert.equal(f.claimsToFollowUp, 0);
  assert.equal(f.incidentsFollowUp, 0);
});
