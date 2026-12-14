import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_AGE_MS, MAX_EVENTS, MAX_QUEUE_BYTES, boundQueue, parseQueue } from '../src/queue.ts';
import { UUID_V4 } from './helpers.mjs';

const NOW = Date.UTC(2026, 11, 14, 12);
let counter = 0;
const uuid = () => {
  counter += 1;
  const hex = counter.toString(16).padStart(12, '0');
  return `00000000-0000-4000-8000-${hex}`;
};
const event = (over = {}) => ({
  id: uuid(),
  install_id: '22222222-2222-4222-8222-222222222222',
  name: 'session_start',
  occurred_at: NOW,
  props: {},
  ...over,
});

test('limits match the client contract', () => {
  assert.equal(MAX_EVENTS, 500);
  assert.equal(MAX_QUEUE_BYTES, 256 * 1024);
  assert.equal(MAX_AGE_MS, 7 * 24 * 3600 * 1000);
  assert.match(uuid(), UUID_V4);
});

test('events older than seven days are pruned and counted', () => {
  const old = event({ occurred_at: NOW - MAX_AGE_MS - 1 });
  const edge = event({ occurred_at: NOW - MAX_AGE_MS });
  const fresh = event();
  const { events, dropped } = boundQueue([old, edge, fresh], NOW);
  assert.deepEqual(
    events.map((e) => e.id),
    [edge.id, fresh.id],
  );
  assert.equal(dropped, 1);
});

test('count is capped at 500 keeping the newest', () => {
  const all = Array.from({ length: 520 }, () => event());
  const { events, dropped } = boundQueue(all, NOW);
  assert.equal(events.length, 500);
  assert.equal(events[0].id, all[20].id);
  assert.equal(events.at(-1).id, all[519].id);
  assert.equal(dropped, 20);
});

test('serialized size is capped at 256 KiB by dropping oldest first', () => {
  const big = () =>
    event({
      props: { feature: 'x'.repeat(60) },
      metadata: {
        version: 'v'.repeat(60),
        os: 'o'.repeat(60),
        device: 'd'.repeat(60),
        locale: 'l'.repeat(20),
      },
    });
  const all = Array.from({ length: 500 }, big);
  const full = JSON.stringify(all).length;
  assert.ok(full > 0);
  const { events } = boundQueue(all, NOW);
  assert.ok(Buffer.byteLength(JSON.stringify(events)) <= MAX_QUEUE_BYTES);
  assert.equal(events.at(-1).id, all.at(-1).id);
  // Build something certain to exceed the cap: 500 events of ~1 KiB each.
  const heavy = Array.from({ length: 500 }, () => event({ metadata: { build: 'b'.repeat(900) } }));
  const bounded = boundQueue(heavy, NOW);
  assert.ok(Buffer.byteLength(JSON.stringify(bounded.events)) <= MAX_QUEUE_BYTES);
  assert.ok(bounded.events.length < 500);
  assert.equal(bounded.dropped, 500 - bounded.events.length);
});

test('input array is not mutated', () => {
  const all = Array.from({ length: 510 }, () => event());
  const copy = [...all];
  boundQueue(all, NOW);
  assert.deepEqual(all, copy);
});

test('parseQueue accepts only well-formed stored events', () => {
  const good = event();
  const raw = JSON.stringify([
    good,
    { id: 'not-a-uuid', install_id: good.install_id, name: 'x', occurred_at: NOW },
    { ...good, id: uuid(), install_id: 'nope' },
    { ...good, id: uuid(), name: 'bad name' },
    { ...good, id: uuid(), occurred_at: 'yesterday' },
    { ...good, id: uuid(), session_id: 'zzz' },
    null,
    7,
    'text',
  ]);
  assert.deepEqual(
    parseQueue(raw).map((e) => e.id),
    [good.id],
  );
});

test('parseQueue tolerates missing, empty and corrupt storage', () => {
  assert.deepEqual(parseQueue(null), []);
  assert.deepEqual(parseQueue(''), []);
  assert.deepEqual(parseQueue('{not json'), []);
  assert.deepEqual(parseQueue('{"a":1}'), []);
});
