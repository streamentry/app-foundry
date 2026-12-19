import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeRecovery, recoveryAge, shouldSnapshot } from '../src/domain/recovery.ts';
import { makeAnimal, makeBackup, makeEvent, parseBackup } from '../src/domain/roster.ts';

const animal = (extra = {}) => makeAnimal({
  id: 'a1', name: 'Mango', species: 'Ball python', morph: 'Pastel', sex: 'female', sinceDate: null,
  enclosure: 'Rack A · Tub 3', feedIntervalDays: 10, notes: '', ...extra,
});
const feed = (id, date) => makeEvent({ id, animalId: 'a1', date, loggedAt: 1_000, note: '', kind: 'feed', item: 'Mouse', count: 1, outcome: 'eaten' });

test('a recovery copy is only written when there are records to recover', () => {
  assert.equal(shouldSnapshot([], []), false);
  assert.equal(shouldSnapshot([animal()], []), true);
  assert.equal(shouldSnapshot([], [feed('f1', '2026-12-01')]), true);
});

test('describeRecovery uses singular and plural forms, including zero', () => {
  const at = (animals, events) => describeRecovery(makeBackup(animals, events, new Date('2026-12-14T00:00:00Z')));
  assert.equal(at([animal()], [feed('f1', '2026-12-01')]), '1 animal and 1 log entry');
  assert.equal(at([animal()], [feed('f1', '2026-12-01'), feed('f2', '2026-12-02')]), '1 animal and 2 log entries');
  assert.equal(at([animal(), animal({ id: 'a2', name: 'Basil' })], []), '2 animals and 0 log entries');
  assert.equal(at([], []), '0 animals and 0 log entries');
});

test('recoveryAge counts local calendar days', () => {
  const now = new Date(2026, 11, 14, 0, 10);
  assert.equal(recoveryAge(new Date(2026, 11, 14, 0, 5).toISOString(), now), 'made today');
  assert.equal(recoveryAge(new Date(2026, 11, 14, 23, 59).toISOString(), now), 'made today');
  assert.equal(recoveryAge(new Date(2026, 11, 13, 23, 50).toISOString(), now), 'made yesterday');
  assert.equal(recoveryAge(new Date(2026, 11, 11, 9, 0).toISOString(), now), 'made 3 days ago');
  assert.equal(recoveryAge(new Date(2026, 0, 1, 9, 0).toISOString(), now), 'made 347 days ago');
});

test('recoveryAge says recently when the timestamp does not parse', () => {
  assert.equal(recoveryAge('', new Date()), 'made recently');
  assert.equal(recoveryAge('not a date', new Date()), 'made recently');
});

test('a recovery copy round-trips through the backup format', () => {
  const a2 = makeAnimal({ ...animal(), id: 'a2', name: 'Basil', feedIntervalDays: null });
  const animals = [animal(), a2];
  const events = [feed('f1', '2026-12-01'), makeEvent({ id: 'n1', animalId: 'a2', date: '2026-12-02', loggedAt: 2_000, note: 'Moved', kind: 'note' })];
  const json = JSON.stringify(makeBackup(animals, events, new Date('2026-12-14T08:00:00Z')));
  const restored = parseBackup(json);
  assert.deepEqual(restored.animals, animals);
  assert.deepEqual(restored.events, events);
  assert.equal(restored.exportedAt, '2026-12-14T08:00:00.000Z');
});
