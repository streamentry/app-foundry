import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, claim } from './fixtures.mjs';

const submitted = () => d.submitClaim(d.makeClaim(claim()), '2026-11-25', TODAY);

test('outstanding is charged minus reimbursed and never below zero', () => {
  assert.equal(d.outstandingMinor(claim()), 12000);
  assert.equal(d.outstandingMinor(claim({ reimbursedMinor: 7550 })), 4450);
  assert.equal(d.outstandingMinor(claim({ reimbursedMinor: 12000 })), 0);
  assert.equal(d.outstandingMinor(claim({ reimbursedMinor: 13000 })), 0);
  assert.equal(d.overReimbursedMinor(claim({ reimbursedMinor: 13000 })), 1000);
  assert.equal(d.overReimbursedMinor(claim({ reimbursedMinor: 5000 })), 0);
});

test('unsubmitted to submitted records the date and one attempt', () => {
  const c = submitted();
  assert.equal(c.status, 'submitted');
  assert.equal(c.submittedOn, '2026-11-25');
  assert.equal(c.attempts, 1);
});

test('submission rejects future dates, dates before service and a second submission', () => {
  const c = d.makeClaim(claim());
  assert.throws(() => d.submitClaim(c, '2026-12-06', TODAY), /future/);
  assert.throws(() => d.submitClaim(c, '2026-11-19', TODAY), /before the service/);
  assert.throws(() => d.submitClaim(submitted(), '2026-11-26', TODAY), /cannot move/);
});

test('full reimbursement and over-reimbursement both give REIMBURSED', () => {
  assert.equal(d.recordOutcome(submitted(), 12000, '2026-12-01', TODAY).status, 'reimbursed');
  const over = d.recordOutcome(submitted(), 12500, '2026-12-01', TODAY);
  assert.equal(over.status, 'reimbursed');
  assert.equal(d.outstandingMinor(over), 0);
  assert.equal(d.overReimbursedMinor(over), 500);
});

test('a partial amount gives PARTLY and keeps the balance outstanding', () => {
  const c = d.recordOutcome(submitted(), 8000, '2026-12-01', TODAY);
  assert.equal(c.status, 'partly');
  assert.equal(c.reimbursedMinor, 8000);
  assert.equal(d.outstandingMinor(c), 4000);
  assert.equal(d.isOpenClaim(c), true);
});

test('zero reimbursed gives DENIED', () => {
  const c = d.recordOutcome(submitted(), 0, '2026-12-01', TODAY);
  assert.equal(c.status, 'denied');
  assert.equal(d.outstandingMinor(c), 12000);
});

test('outcome needs a submission, a valid date and a total that does not go down', () => {
  assert.throws(() => d.recordOutcome(d.makeClaim(claim()), 100, '2026-12-01', TODAY), /Submit the claim/);
  assert.throws(() => d.recordOutcome(submitted(), 100, '2026-11-24', TODAY), /before the submission/);
  assert.throws(() => d.recordOutcome(submitted(), 100, '2026-12-09', TODAY), /future/);
  assert.throws(() => d.recordOutcome(submitted(), -1, '2026-12-01', TODAY), /out of range/);
  const partly = d.recordOutcome(submitted(), 8000, '2026-12-01', TODAY);
  const again = d.resubmitClaim(partly, '2026-12-02', TODAY);
  assert.throws(() => d.recordOutcome(again, 7000, '2026-12-03', TODAY), /less than/);
});

test('denied or partly claims can be resubmitted and then settle', () => {
  const partly = d.recordOutcome(submitted(), 8000, '2026-12-01', TODAY);
  const again = d.resubmitClaim(partly, '2026-12-02', TODAY);
  assert.equal(again.status, 'resubmitted');
  assert.equal(again.attempts, 2);
  assert.equal(again.reimbursedMinor, 8000);
  assert.equal(d.recordOutcome(again, 12000, '2026-12-04', TODAY).status, 'reimbursed');
  assert.equal(d.recordOutcome(again, 9500, '2026-12-04', TODAY).status, 'partly');
  const noMore = d.recordOutcome(again, 8000, '2026-12-04', TODAY);
  assert.equal(noMore.status, 'denied');
  assert.equal(noMore.reimbursedMinor, 8000);
});

test('resubmission is only for denied or partly claims and not before the last outcome', () => {
  assert.throws(() => d.resubmitClaim(submitted(), '2026-12-02', TODAY), /cannot move/);
  assert.throws(() => d.resubmitClaim(d.makeClaim(claim()), '2026-12-02', TODAY), /cannot move/);
  const denied = d.recordOutcome(submitted(), 0, '2026-12-01', TODAY);
  assert.throws(() => d.resubmitClaim(denied, '2026-11-30', TODAY), /before the last outcome/);
  const paid = d.recordOutcome(submitted(), 12000, '2026-12-01', TODAY);
  assert.throws(() => d.resubmitClaim(paid, '2026-12-02', TODAY), /cannot move/);
});

test('any open claim can be closed with a reason, and a closed claim is final', () => {
  const closed = d.closeClaim(d.makeClaim(claim()), 'Not covered', '2026-12-02', TODAY);
  assert.equal(closed.status, 'closed');
  assert.equal(closed.closeReason, 'Not covered');
  assert.equal(d.isOpenClaim(closed), false);
  assert.throws(() => d.closeClaim(closed, 'Again', '2026-12-03', TODAY), /cannot move/);
  assert.throws(() => d.closeClaim(d.makeClaim(claim()), '  ', '2026-12-02', TODAY), /required/);
  assert.equal(d.closeClaim(submitted(), 'Gave up', '2026-12-02', TODAY).status, 'closed');
  assert.equal(d.closeClaim(d.recordOutcome(submitted(), 12000, '2026-12-01', TODAY), 'Filed away', '2026-12-02', TODAY).status, 'closed');
});

test('the transition table matches the documented machine', () => {
  const t = d.CLAIM_TRANSITIONS;
  assert.deepEqual(t.unsubmitted, ['submitted', 'closed']);
  assert.ok(d.canTransitionClaim('denied', 'resubmitted'));
  assert.ok(d.canTransitionClaim('partly', 'resubmitted'));
  assert.ok(!d.canTransitionClaim('reimbursed', 'resubmitted'));
  assert.ok(!d.canTransitionClaim('unsubmitted', 'reimbursed'));
  assert.deepEqual(t.closed, []);
});

test('open total sums outstanding over open claims only', () => {
  const claims = [
    claim({ id: 'a', chargedMinor: 10000 }),
    claim({ id: 'b', chargedMinor: 20000, status: 'partly', submittedOn: '2026-11-25', attempts: 1, reimbursedMinor: 5000, outcomeOn: '2026-12-01' }),
    claim({ id: 'c', chargedMinor: 9999, status: 'reimbursed', submittedOn: '2026-11-25', attempts: 1, reimbursedMinor: 9999, outcomeOn: '2026-12-01' }),
    claim({ id: 'e', chargedMinor: 7000, status: 'closed', closedOn: '2026-12-01', closeReason: 'Dropped' }),
  ].map(d.makeClaim);
  assert.equal(d.openClaimsMinor(claims), 10000 + 15000);
  const totals = d.claimTotals(claims);
  assert.equal(totals.chargedMinor, 10000 + 20000 + 9999 + 7000);
  assert.equal(totals.reimbursedMinor, 5000 + 9999);
  assert.equal(totals.outstandingMinor, 25000);
  assert.equal(totals.count, 4);
});

test('charge edits lock once money is recorded', () => {
  assert.equal(d.canEditCharge(d.makeClaim(claim())), true);
  assert.equal(d.canEditCharge(d.recordOutcome(submitted(), 100, '2026-12-01', TODAY)), false);
  assert.equal(d.canEditCharge(d.recordOutcome(submitted(), 0, '2026-12-01', TODAY)), true);
});

test('range filter is inclusive, per child and oldest first', () => {
  const list = [
    claim({ id: 'x1', serviceOn: '2026-10-31' }), claim({ id: 'x2', serviceOn: '2026-11-01' }),
    claim({ id: 'x3', serviceOn: '2026-11-30' }), claim({ id: 'x4', serviceOn: '2026-12-01' }), claim({ id: 'x5', serviceOn: '2026-11-15', childId: 'ch2' }),
  ];
  assert.deepEqual(d.claimsInRange(list, 'ch1', '2026-11-01', '2026-11-30').map((c) => c.id), ['x2', 'x3']);
  assert.throws(() => d.claimsInRange(list, 'ch1', '2026-12-01', '2026-11-01'), /after/);
});
