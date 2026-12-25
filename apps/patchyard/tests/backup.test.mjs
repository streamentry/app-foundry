import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_BACKUP_BYTES,
  MAX_PLANS,
  backupText,
  parseBackup,
  plansToAdd,
  roomFor,
} from '../src/core/backup.ts';
import { applyTemplate, newPlan } from '../src/core/plan.ts';

const one = newPlan('in', 'p1', 'One', 1);
const two = applyTemplate(newPlan('cm', 'p2', 'Two', 2), 'rails');
const text = backupText([one, two], new Date(0));

test('round trip', () => {
  assert.deepEqual(parseBackup(text), [one, two]);
});

test('anything that is not a whole, valid backup is refused', () => {
  const doc = JSON.parse(text);
  const bad = {
    empty: '',
    broken: text.slice(0, -5),
    array: '[]',
    null: 'null',
    'other app': JSON.stringify({ ...doc, app: 'other' }),
    'no plans': JSON.stringify({ ...doc, plans: undefined }),
    'same id twice': JSON.stringify({ ...doc, plans: [one, one] }),
    'one damaged plan among good ones': JSON.stringify({
      ...doc,
      plans: [one, { ...two, usable: 5 }],
    }),
    'too many': JSON.stringify({
      ...doc,
      plans: Array.from({ length: 501 }, (_, i) => ({ ...one, id: `x${i}` })),
    }),
  };
  for (const [why, raw] of Object.entries(bad))
    assert.throws(() => parseBackup(raw), RangeError, why);
  assert.throws(() => parseBackup(JSON.stringify({ ...doc, format: 2 })), /newer version/);
});

test('as many plans as the app holds can be backed up and restored, and no more', () => {
  const many = (n) =>
    Array.from({ length: n }, (_, i) => ({
      ...two,
      id: `x${i}`,
      cut: Array.from({ length: 50 }, (_, k) => `${k}:${'k'.repeat(60)}`),
    }));
  const full = backupText(many(MAX_PLANS), new Date(0));
  assert.ok(new TextEncoder().encode(full).length <= MAX_BACKUP_BYTES);
  assert.equal(parseBackup(full).length, MAX_PLANS);
  assert.throws(() => backupText(many(MAX_PLANS + 1), new Date(0)), /500 plans/);
  const over = JSON.stringify({ ...JSON.parse(text), plans: many(MAX_PLANS + 1) });
  assert.throws(() => parseBackup(over), /500 plans/);
});

test('new and restored plans are only taken while there is room', () => {
  assert.deepEqual(
    [roomFor(0), roomFor(MAX_PLANS - 1), roomFor(MAX_PLANS), roomFor(MAX_PLANS + 5)],
    [MAX_PLANS, 1, 0, 0],
  );
});

test('restoring adds and never replaces', () => {
  let n = 0;
  const id = () => `new${++n}`;
  // Nothing saved: both arrive with their own ids.
  assert.deepEqual(plansToAdd([], [one, two], id), [one, two]);
  // The same plan is already here: nothing to do.
  assert.deepEqual(plansToAdd([one, two], [one, two], id), []);
  // It was changed since: the backup's version arrives as a second plan and the saved one is untouched.
  const changed = { ...one, name: 'One, changed' };
  assert.deepEqual(plansToAdd([changed], [one], id), [{ ...one, id: 'new1' }]);
});

test('restoring twice adds nothing the second time', () => {
  let n = 0;
  const id = () => `new${++n}`;
  const changed = { ...one, name: 'One, changed' };
  const after = [changed, ...plansToAdd([changed], [one, two], id)];
  assert.deepEqual(plansToAdd(after, [one, two], id), []);
});
