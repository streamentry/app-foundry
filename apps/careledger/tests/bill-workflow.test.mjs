import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, appealing, fields, makeCtx, matched, questioned, received, statement } from './fixtures.mjs';

test('mismatch is the amount the bill asks for minus your share, in cents', () => {
  assert.equal(d.mismatchMinor(21050, statement), 15050);
  assert.equal(d.mismatchMinor(2000, statement), -4000);
  assert.equal(d.mismatchMinor(6000, statement), 0);
  assert.equal(d.mismatchMinor(6000, null), null);
});

test('mismatch sentence says what differs and never that the bill is wrong', () => {
  assert.equal(d.mismatchView(15050, 'USD').text, 'Bill asks $150.50 more than the statement shows');
  assert.equal(d.mismatchView(15050, 'USD').kind, 'more');
  assert.equal(d.mismatchView(-4000, 'USD').text, 'Bill asks $40.00 less than the statement shows');
  assert.equal(d.mismatchView(0, 'USD').text, 'Matches');
  for (const n of [15050, -4000, 0]) assert.ok(!/wrong|overcharg|error/i.test(d.mismatchView(n, 'USD').text));
});

test('a new bill starts RECEIVED with one history entry and no statement', () => {
  const b = received();
  assert.equal(b.state, 'received');
  assert.equal(b.statement, null);
  assert.equal(b.events.length, 1);
  assert.equal(b.events[0].kind, 'created');
});

test('the first statement moves RECEIVED to MATCHED; later edits keep the state', () => {
  const ctx = makeCtx();
  const m = d.applyStatement(received({}, ctx), statement, ctx);
  assert.equal(m.state, 'matched');
  assert.equal(m.statement.shareMinor, 6000);
  const again = d.applyStatement(m, { ...statement, shareMinor: 7000 }, ctx);
  assert.equal(again.state, 'matched');
  assert.equal(again.statement.shareMinor, 7000);
  assert.equal(again.events.length, 3);
});

test('statement amounts must be whole non-negative cents', () => {
  const ctx = makeCtx();
  assert.throws(() => d.applyStatement(received({}, ctx), { ...statement, shareMinor: -1 }, ctx), RangeError);
  assert.throws(() => d.applyStatement(received({}, ctx), { ...statement, allowedMinor: 1.5 }, ctx), RangeError);
});

test('valid transitions follow RECEIVED > MATCHED > PAY or QUESTION', () => {
  assert.ok(d.canTransition('received', 'matched'));
  assert.ok(d.canTransition('matched', 'pay'));
  assert.ok(d.canTransition('matched', 'question'));
  assert.ok(d.canTransition('question', 'appealPrep'));
  assert.ok(d.canTransition('appealPrep', 'appealSent'));
  assert.ok(d.canTransition('appealSent', 'decided'));
  assert.ok(d.canTransition('decided', 'closed'));
  for (const s of ['received', 'matched', 'pay', 'question', 'appealPrep', 'appealSent', 'decided']) assert.ok(d.canTransition(s, 'void'), s);
});

test('invalid transitions are rejected', () => {
  assert.ok(!d.canTransition('received', 'pay'));
  assert.ok(!d.canTransition('matched', 'appealSent'));
  assert.ok(!d.canTransition('appealPrep', 'decided'));
  assert.ok(!d.canTransition('paid', 'void'));
  assert.ok(!d.canTransition('closed', 'received'));
  assert.ok(!d.canTransition('void', 'received'));
  const ctx = makeCtx();
  assert.throws(() => d.advance(received({}, ctx), 'pay', {}, ctx), /cannot move/);
  assert.throws(() => d.advance(matched(ctx), 'matched', {}, ctx), RangeError);
  assert.throws(() => d.advance(received({}, ctx), 'matched', {}, ctx), /cannot move|statement/);
});

test('PAY becomes PAID only with a payment record', () => {
  const ctx = makeCtx();
  const pay = d.advance(matched(ctx), 'pay', {}, ctx);
  assert.throws(() => d.advance(pay, 'paid', {}, ctx), /payment/);
  assert.throws(() => d.advance(pay, 'paid', { payment: { date: '2026-12-06', amountMinor: 0, method: 'check', note: '' } }, ctx), RangeError);
  const paid = d.advance(pay, 'paid', { payment: { date: '2026-12-06', amountMinor: 6000, method: 'check', note: 'No 1042' } }, ctx);
  assert.equal(paid.state, 'paid');
  assert.equal(paid.payment.amountMinor, 6000);
  assert.equal(paid.events.at(-1).kind, 'payment');
});

test('a paid bill is read-only except for notes', () => {
  const ctx = makeCtx();
  const paid = d.advance(d.advance(matched(ctx), 'pay', {}, ctx), 'paid', { payment: { date: '2026-12-06', amountMinor: 6000, method: 'cash', note: '' } }, ctx);
  assert.ok(d.isLocked('paid'));
  assert.throws(() => d.editDetails(paid, fields, ctx), /read-only/);
  assert.throws(() => d.applyStatement(paid, statement, ctx), /no longer/);
  assert.throws(() => d.advance(paid, 'void', { reason: 'x' }, ctx), /cannot move/);
  const noted = d.addNote(paid, 'Plan reprocessed the claim', ctx);
  assert.equal(noted.events.at(-1).text, 'Plan reprocessed the claim');
  assert.equal(noted.payment.amountMinor, 6000);
  assert.equal(noted.events.length, paid.events.length + 1);
});

test('QUESTION starts an appeal with editable starter steps and no legal text', () => {
  const b = appealing();
  assert.equal(b.state, 'appealPrep');
  assert.deepEqual(b.steps.map((s) => s.title), d.STARTER_STEPS);
  assert.equal(d.STARTER_STEPS.length, 6);
  assert.ok(b.steps.every((s) => !s.done));
  assert.ok(!d.STARTER_STEPS.some((t) => /statute|law|deadline of|days to appeal/i.test(t)));
});

test('checklist can be added to, renamed, ticked and trimmed while the appeal is open', () => {
  const ctx = makeCtx();
  let b = appealing(ctx);
  const first = b.steps[0].id;
  b = d.toggleStep(b, first);
  assert.ok(b.steps[0].done);
  b = d.renameStep(b, first, 'Call the plan');
  assert.equal(b.steps[0].title, 'Call the plan');
  b = d.addStep(b, 'Ask Dad to sign', 'extra1');
  assert.equal(b.steps.length, 7);
  b = d.removeStep(b, 'extra1');
  assert.equal(b.steps.length, 6);
  assert.throws(() => d.addStep(b, '   ', 'x'), /required/);
  assert.throws(() => d.addStep(matched(ctx), 'x', 'y'), /no longer/);
});

test('DECIDED needs an outcome, then CLOSED; outcomes are the three the brief lists', () => {
  const ctx = makeCtx();
  const sent = d.advance(appealing(ctx), 'appealSent', {}, ctx);
  assert.throws(() => d.advance(sent, 'decided', {}, ctx), /outcome/);
  const decided = d.advance(sent, 'decided', { outcome: 'partly' }, ctx);
  assert.equal(decided.outcome, 'partly');
  assert.ok(decided.events.at(-1).text.includes('Partly'));
  const closed = d.advance(decided, 'closed', {}, ctx);
  assert.equal(closed.state, 'closed');
  assert.ok(d.isLocked('closed'));
  assert.deepEqual([...d.OUTCOMES], ['overturned', 'partly', 'upheld']);
  assert.throws(() => d.advance(sent, 'decided', { outcome: 'won' }, ctx), RangeError);
});

test('VOID needs a reason, records the date and locks the bill', () => {
  const ctx = makeCtx();
  const b = questioned(ctx);
  assert.throws(() => d.advance(b, 'void', {}, ctx), /Reason/);
  assert.throws(() => d.advance(b, 'void', { reason: '   ' }, ctx), /Reason/);
  const v = d.advance(b, 'void', { reason: 'Duplicate of another bill' }, ctx);
  assert.equal(v.state, 'void');
  assert.deepEqual(v.voided, { on: TODAY, reason: 'Duplicate of another bill' });
  assert.throws(() => d.editDetails(v, fields, ctx), /read-only/);
});

test('appeal-by date: set by the user, days left are whole local days, 7 or fewer is soon', () => {
  const ctx = makeCtx();
  const b = d.setAppealBy(questioned(ctx), '2026-12-12', ctx);
  assert.equal(b.appealBy, '2026-12-12');
  const seven = d.deadlineInfo('2026-12-12', '2026-12-05');
  assert.deepEqual([seven.days, seven.soon, seven.passed, seven.label], [7, true, false, '7 days left']);
  assert.equal(d.deadlineInfo('2026-12-13', '2026-12-05').soon, false);
  assert.equal(d.deadlineInfo('2026-12-05', '2026-12-05').label, 'Today');
  assert.equal(d.deadlineInfo('2026-12-06', '2026-12-05').label, '1 day left');
  const past = d.deadlineInfo('2026-12-03', '2026-12-05');
  assert.deepEqual([past.days, past.passed, past.soon, past.label], [-2, true, false, '2 days past']);
  assert.throws(() => d.setAppealBy(matched(ctx), '2026-12-12', ctx), /no longer/);
  assert.throws(() => d.setAppealBy(questioned(ctx), '2026-02-31', ctx), RangeError);
  assert.equal(d.setAppealBy(b, null, ctx).appealBy, null);
});

test('details can be edited while open and the change is logged', () => {
  const ctx = makeCtx();
  const b = d.editDetails(matched(ctx), { ...fields, askedMinor: 9999 }, ctx);
  assert.equal(b.askedMinor, 9999);
  assert.equal(b.events.at(-1).kind, 'edited');
  assert.throws(() => d.editDetails(b, { ...fields, provider: '  ' }, ctx), /required/);
});

test('bills tie their state to the records they must carry', () => {
  const ctx = makeCtx();
  assert.throws(() => d.makeBill({ ...matched(ctx), statement: null }), /statement/);
  assert.throws(() => d.makeBill({ ...matched(ctx), payment: { date: TODAY, amountMinor: 1, method: 'cash', note: '' } }), /paid bill only/);
  assert.throws(() => d.makeBill({ ...matched(ctx), state: 'paid' }), /paid bill only/);
  assert.throws(() => d.makeBill({ ...matched(ctx), outcome: 'upheld' }), /decided bill only/);
  assert.throws(() => d.makeBill({ ...matched(ctx), state: 'decided' }), /outcome/);
  assert.throws(() => d.makeBill({ ...matched(ctx), state: 'void' }), /void record/);
});

test('next date is the nearer of due and appeal-by, and none once locked', () => {
  const ctx = makeCtx();
  const b = d.setAppealBy(questioned(ctx), '2026-12-10', ctx);
  assert.deepEqual(d.nextDateOf(b), { date: '2026-12-10', kind: 'appeal' });
  assert.deepEqual(d.nextDateOf(matched(ctx)), { date: '2026-12-20', kind: 'due' });
  assert.equal(d.nextDateOf(received({ dueDate: null }, ctx)), null);
  assert.equal(d.nextDateOf(d.advance(b, 'void', { reason: 'x' }, ctx)), null);
});

test('stations: received, matched (and pay), appeal (question to decided), closed (paid, closed, void)', () => {
  const at = Object.fromEntries(d.BILL_STATES.map((s) => [s, d.stationOf(s)]));
  assert.deepEqual(at, { received: 0, matched: 1, pay: 1, question: 2, paid: 3, appealPrep: 2, appealSent: 2, decided: 2, closed: 3, void: 3 });
  assert.deepEqual([...d.STATION_LABELS], ['Received', 'Matched', 'Appeal', 'Closed']);
});
