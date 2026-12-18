import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('equal snapshots are not a change', () => {
  assert.equal(d.fieldsChanged({ a: 'x', n: 1, b: true, z: null }, { a: 'x', n: 1, b: true, z: null }), false);
  assert.equal(d.fieldsChanged({}, {}), false);
});

test('a changed string is a change', () => {
  assert.equal(d.fieldsChanged({ place: 'School gate' }, { place: 'Home' }), true);
});

test('null and empty string are different', () => {
  assert.equal(d.fieldsChanged({ cancelledBy: null }, { cancelledBy: '' }), true);
});

test('dates compare by time', () => {
  const t = new Date('2026-12-05T08:00:00.000Z');
  assert.equal(d.fieldsChanged({ at: t }, { at: new Date(t.getTime()) }), false);
  assert.equal(d.fieldsChanged({ at: t }, { at: new Date('2026-12-05T08:01:00.000Z') }), true);
});

test('arrays compare by length and element order', () => {
  assert.equal(d.fieldsChanged({ kids: ['Ana', 'Ben'] }, { kids: ['Ana', 'Ben'] }), false);
  assert.equal(d.fieldsChanged({ kids: ['Ana'] }, { kids: ['Ana', 'Ben'] }), true);
  assert.equal(d.fieldsChanged({ kids: ['Ana', 'Ben'] }, { kids: ['Ben', 'Ana'] }), true);
  assert.equal(d.fieldsChanged({ kids: [] }, { kids: [] }), false);
});

test('a key added on either side is a change', () => {
  assert.equal(d.fieldsChanged({ a: 'x' }, { a: 'x', b: 'y' }), true);
  assert.equal(d.fieldsChanged({ a: 'x', b: 'y' }, { a: 'x' }), true);
});
