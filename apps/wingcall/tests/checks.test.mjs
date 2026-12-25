import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runChecks } from '../src/domain/checks.ts';
import { HOUSE, act, pause, recital } from './kit.mjs';

const found = (items, over) => runChecks(recital(items, over), HOUSE);
const kinds = (items, over) => found(items, over).map((c) => c.kind);
const by = (...performers) => ({ performers });

test('a clean programme has nothing to say', () => {
  assert.deepEqual(kinds([act('a'), act('b'), act('c')]), []);
  assert.deepEqual(kinds([]), []);
});

test('the same performer twice in a row, however the name is typed', () => {
  const [c, ...rest] = found([act('a', by('Ada Sample')), act('b', by('Ben', ' ada  SAMPLE'))]);
  assert.deepEqual([c.kind, c.itemId, c.otherId, c.severity], ['straight', 'b', 'a', 'fix']);
  assert.equal(rest.length, 0);
});

test('less than the rest between two appearances', () => {
  const between = (seconds) =>
    found([act('a', by('Ada')), act('x', { seconds }), act('b', by('Ada'))]);
  assert.deepEqual(
    between(120).map((c) => [c.kind, c.itemId, c.minutes]),
    [['soon', 'b', 2]],
  );
  assert.deepEqual(between(300), [], 'five minutes and two walks');
});

test('an interval separates two acts, and only its length counts', () => {
  assert.deepEqual(kinds([act('a', by('Ada')), pause('i'), act('b', by('Ada'))]), []);
  assert.deepEqual(kinds([act('a', by('Ada')), pause('i', 'interval', 60), act('b', by('Ada'))]), [
    'soon',
  ]);
});

test('an accompanist who also performs is in two places', () => {
  const plays = act('a', { accompanist: 'Ben' });
  assert.deepEqual(kinds([plays, act('b', by('Ben'))]), ['accompanist']);
  assert.deepEqual(kinds([act('b', by('Ben')), plays]), ['accompanist']);
  assert.deepEqual(kinds([plays, act('b', { accompanist: 'Ben' })]), [], 'staying at the piano');
  const twice = found([act('a', { performers: ['Ben', 'Ada'], accompanist: 'ben' })]);
  assert.deepEqual([twice[0].kind, twice[0].severity], ['twice', 'fix']);
});

test('acts without a length', () => {
  const c = found([act('a'), act('b', { seconds: null })]);
  assert.deepEqual([c.length, c[0].kind, c[0].itemId], [1, 'length', 'b']);
});

test('over the target, by how much', () => {
  const c = found([act('a', { seconds: 3000 })], { target: 940 });
  assert.deepEqual([c[0].kind, c[0].minutes, c[0].severity], ['target', 10, 'fix']);
  assert.deepEqual(kinds([act('a', { seconds: 3000 })], { target: 950 }), []);
});

test('a long programme wants an interval', () => {
  const long = Array.from({ length: 13 }, (_, i) => act(`a${i}`, { seconds: 300 }));
  assert.deepEqual(kinds(long), ['interval']);
  assert.deepEqual(kinds([...long, pause('i'), act('z')]), []);
  assert.deepEqual(kinds(long.slice(0, 5)), []);
});

test('levels are only mentioned when there are some, and only as a hint', () => {
  const l = (...levels) => levels.map((level, i) => act(`a${i}`, { level }));
  assert.deepEqual(kinds(l(null, null, null)), []);
  assert.deepEqual(kinds(l(1, null, 2, 5)), []);
  const [c] = found(l(1, 5, 2));
  assert.deepEqual([c.kind, c.severity, c.itemId], ['levels', 'hint', 'a2']);
});

test('what has to be fixed comes first', () => {
  const c = found([act('x', { seconds: null }), act('a', by('Ada')), act('b', by('Ada'))]);
  assert.deepEqual(
    c.map((x) => x.kind),
    ['straight', 'length'],
  );
});
