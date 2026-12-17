import test from 'node:test';
import assert from 'node:assert/strict';
import { actionDoneMessage, claimOutcomeMessage, claimSubmittedMessage } from '../src/domain/announce.ts';

test('action done message speaks the action text', () => {
  assert.equal(actionDoneMessage('Send both reports'), 'Done: Send both reports');
});

test('action done message trims surrounding whitespace', () => {
  assert.equal(actionDoneMessage('   Call the case manager  \n'), 'Done: Call the case manager');
});

test('action done message keeps text of exactly 80 characters', () => {
  const text = 'a'.repeat(80);
  assert.equal(actionDoneMessage(text), `Done: ${text}`);
});

test('action done message cuts text of 81 characters to 79 plus an ellipsis', () => {
  const text = 'b'.repeat(81);
  const spoken = actionDoneMessage(text);
  assert.equal(spoken, `Done: ${'b'.repeat(79)}…`);
  assert.equal(spoken.slice('Done: '.length).length, 80);
});

test('action done message measures length after trimming', () => {
  const text = `   ${'c'.repeat(80)}   `;
  assert.equal(actionDoneMessage(text), `Done: ${'c'.repeat(80)}`);
});

test('claim submitted message distinguishes resubmission', () => {
  assert.equal(claimSubmittedMessage(false), 'Claim marked submitted');
  assert.equal(claimSubmittedMessage(true), 'Claim marked resubmitted');
});

test('claim outcome message for each status', () => {
  assert.equal(claimOutcomeMessage('reimbursed', '$0.00'), 'Claim reimbursed in full');
  assert.equal(claimOutcomeMessage('partly', '$40.00'), 'Claim part paid. $40.00 still owed');
  assert.equal(claimOutcomeMessage('denied', '$120.00'), 'Claim marked denied');
  assert.equal(claimOutcomeMessage('submitted', '$120.00'), 'Claim saved');
  assert.equal(claimOutcomeMessage('resubmitted', '$120.00'), 'Claim saved');
  assert.equal(claimOutcomeMessage('closed', '$0.00'), 'Claim saved');
  assert.equal(claimOutcomeMessage('unsubmitted', '$0.00'), 'Claim saved');
});
