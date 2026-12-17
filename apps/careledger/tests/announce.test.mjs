import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { statement } from './fixtures.mjs';

test('spoken move line names the new state, the decided outcome, or the special cases', () => {
  assert.equal(d.moveMessage('pay'), 'Marked to pay');
  assert.equal(d.moveMessage('appealPrep'), 'Moved to Appeal prep');
  assert.equal(d.moveMessage('question'), 'Marked as having a question');
  assert.equal(d.moveMessage('paid'), 'Marked paid');
  assert.equal(d.moveMessage('void'), 'Bill voided');
  assert.equal(d.moveMessage('decided', 'partly'), 'Decided: Partly');
  assert.equal(d.moveMessage('decided'), 'Moved to Decided');
});

test('spoken statement line reads the same difference sentence the bill shows', () => {
  assert.equal(d.statementSavedMessage(21050, statement, 'USD'), 'Statement saved. Bill asks $150.50 more than the statement shows');
  assert.equal(d.statementSavedMessage(6000, statement, 'USD'), 'Statement saved. Matches');
  assert.equal(d.statementSavedMessage(2000, statement, 'USD'), 'Statement saved. Bill asks $40.00 less than the statement shows');
});

test('one-way confirmations exist exactly for appeal start, appeal sent and close', () => {
  const withText = d.BILL_STATES.filter((to) => d.oneWayConfirm(to) !== null);
  assert.deepEqual(withText.sort(), ['appealPrep', 'appealSent', 'closed']);
});

test('every one-way move is one the state machine cannot take back to pay', () => {
  for (const to of d.BILL_STATES) {
    const ask = d.oneWayConfirm(to);
    if (ask === null) continue;
    assert.equal(d.canTransition(to, 'pay'), false, `${to} must not return to pay`);
    assert.ok(ask.title.length > 0 && ask.message.length > 0 && ask.action.length > 0);
  }
});

test('spoken and confirmation copy never blames the bill', () => {
  const texts = [
    ...d.BILL_STATES.map((to) => d.moveMessage(to)),
    d.moveMessage('decided', 'upheld'),
    d.statementSavedMessage(21050, statement, 'USD'),
    ...d.BILL_STATES.map((to) => d.oneWayConfirm(to)).filter((c) => c !== null).flatMap((c) => [c.title, c.message, c.action]),
  ];
  for (const text of texts) assert.ok(!/wrong|overcharg/i.test(text), text);
});
