import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, build, expenseInput, handoverInput, incidentInput, noteInput } from './helpers.mjs';

test('a late handover is announced with its minutes, new and updated wording', () => {
  const late = build(handoverInput());
  assert.equal(d.savedAnnouncement(late, true, 'USD'), 'Handover saved, 12 min late.');
  assert.equal(d.savedAnnouncement(late, false, 'USD'), 'Handover updated, 12 min late.');
});

test('each handover outcome reads as its lowercase label', () => {
  const onTime = build(handoverInput({ actualAt: at('2026-12-05T08:00:00.000Z') }));
  assert.equal(d.savedAnnouncement(onTime, true, 'USD'), 'Handover saved, on time.');
  const missed = build(handoverInput({ result: 'missed', actualAt: null }));
  assert.equal(d.savedAnnouncement(missed, true, 'USD'), 'Handover saved, missed.');
  const cancelled = build(handoverInput({ result: 'cancelled', actualAt: null, cancelledBy: 'me' }));
  assert.equal(d.savedAnnouncement(cancelled, true, 'USD'), 'Handover saved, cancelled ahead.');
});

test('an expense announces its amount and the other parent share in the currency', () => {
  const e = build(expenseInput({ amountMinor: 12345, otherShareBps: 5000 }));
  assert.equal(d.savedAnnouncement(e, true, 'USD'), 'Expense saved, $123.45, their share $61.73.');
  assert.equal(d.savedAnnouncement(e, false, 'USD'), 'Expense updated, $123.45, their share $61.73.');
});

test('incidents and notes announce only their kind and the verb', () => {
  assert.equal(d.savedAnnouncement(build(incidentInput()), true, 'USD'), 'Incident saved.');
  assert.equal(d.savedAnnouncement(build(incidentInput()), false, 'USD'), 'Incident updated.');
  assert.equal(d.savedAnnouncement(build(noteInput({ occurredAt: at('2026-12-02T09:00:00.000Z') })), true, 'USD'), 'Note saved.');
  assert.equal(d.savedAnnouncement(build(noteInput()), false, 'USD'), 'Note updated.');
});
