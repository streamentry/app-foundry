import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { manifestFailures, listingFailures, duplicateIntents } from '../check-discovery.mjs';

const template = JSON.parse(readFileSync(new URL('../../docs/discovery/template.json', import.meta.url), 'utf8'));

test('draft passes, release does not', () => {
  assert.deepEqual(manifestFailures(template, template.app), []);
  const errors = manifestFailures(template, template.app, true, ['ios', 'android']);
  assert.ok(errors.some((s) => s.includes('demand not observed')));
  assert.ok(errors.includes('missing selected intent for android'));
});

test('UTF-8 keyword byte limit', () => {
  const l = { name: 'Example', subtitle: 'Private log', description: 'Log tasks.', keywords: '界'.repeat(34) };
  assert.ok(listingFailures(l, 'apple').some((s) => s.includes('100 UTF-8 bytes')));
  l.keywords = 'private,offline';
  assert.deepEqual(listingFailures(l, 'apple'), []);
});

test('unknown demand cannot contain a numeric value', () => {
  const rec = structuredClone(template);
  rec.intents[0].evidence.value = 42;
  assert.ok(manifestFailures(rec, rec.app).some((s) => s.includes('unknown demand')));
});

test('primary intent owner is scoped by channel and market', () => {
  const a = structuredClone(template), b = structuredClone(template);
  a.intents[0].query = 'offline notes';
  b.intents[0].query = 'Offline   Notes';
  assert.equal(duplicateIntents([['a', a], ['b', b]]).length, 1);
  b.intents[0].country = 'GB';
  assert.deepEqual(duplicateIntents([['a', a], ['b', b]]), []);
});
