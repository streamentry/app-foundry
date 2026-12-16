import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultExit, endTripOn } from '../src/domain/trips.ts';
import { trip } from './fixtures.mjs';

test('endTripOn sets the exit date on a new copy and leaves the input unchanged', () => {
  const open = Object.freeze(trip('FR', '2026-12-01', null));
  const ended = endTripOn(open, '2026-12-05');
  assert.equal(ended.exit, '2026-12-05');
  assert.equal(ended.entry, '2026-12-01');
  assert.equal(ended.id, open.id);
  assert.notEqual(ended, open);
  assert.equal(open.exit, null);
});

test('endTripOn accepts an exit on the entry day', () => {
  assert.equal(endTripOn(trip('FR', '2026-12-05', null), '2026-12-05').exit, '2026-12-05');
});

test('endTripOn rejects an exit before the entry date', () => {
  assert.throws(() => endTripOn(trip('FR', '2026-12-05', null), '2026-12-04'), {
    message: 'The exit date cannot be before the entry date.',
  });
});

test('endTripOn rejects a trip that is already closed', () => {
  assert.throws(() => endTripOn(trip('FR', '2026-12-01', '2026-12-03'), '2026-12-05'), {
    message: 'Only a trip you are still on can be ended.',
  });
});

test('endTripOn rejects a planned trip', () => {
  assert.throws(() => endTripOn(trip('FR', '2027-02-01', null, { planned: true }), '2027-02-05'), {
    message: 'Only a trip you are still on can be ended.',
  });
});

test('defaultExit is today when today is on or after the entry', () => {
  assert.equal(defaultExit('2026-11-20', '2026-12-05'), '2026-12-05');
  assert.equal(defaultExit('2026-12-05', '2026-12-05'), '2026-12-05');
});

test('defaultExit is the entry date when the entry is after today', () => {
  assert.equal(defaultExit('2027-02-01', '2026-12-05'), '2027-02-01');
});
