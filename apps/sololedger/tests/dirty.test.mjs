import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('equal snapshots are not a change', () => {
  assert.equal(d.fieldsChanged({ a: 'x', n: 1, b: true, z: null }, { a: 'x', n: 1, b: true, z: null }), false);
  assert.equal(d.fieldsChanged({}, {}), false);
});

test('a changed string is a change', () => {
  assert.equal(d.fieldsChanged({ description: 'Tutoring' }, { description: 'Tutoring two' }), true);
});

test('a changed number is a change', () => {
  assert.equal(d.fieldsChanged({ taxBps: 2000 }, { taxBps: 825 }), true);
  assert.equal(d.fieldsChanged({ taxBps: 0 }, { taxBps: 0 }), false);
});

test('null and empty string are different', () => {
  assert.equal(d.fieldsChanged({ categoryId: null }, { categoryId: '' }), true);
});

test('a missing key counts as a change', () => {
  assert.equal(d.fieldsChanged({ note: '' }, {}), true);
  assert.equal(d.fieldsChanged({}, { note: '' }), true);
});

test('dates compare by time', () => {
  const t = new Date('2026-12-05T08:00:00.000Z');
  assert.equal(d.fieldsChanged({ at: t }, { at: new Date(t.getTime()) }), false);
  assert.equal(d.fieldsChanged({ at: t }, { at: new Date('2026-12-05T08:01:00.000Z') }), true);
});

test('arrays compare by length and element order', () => {
  assert.equal(d.fieldsChanged({ tags: ['a', 'b'] }, { tags: ['a', 'b'] }), false);
  assert.equal(d.fieldsChanged({ tags: ['a'] }, { tags: ['a', 'b'] }), true);
  assert.equal(d.fieldsChanged({ tags: ['a', 'b'] }, { tags: ['b', 'a'] }), true);
  assert.equal(d.fieldsChanged({ tags: [] }, { tags: [] }), false);
});

test('a boolean flip is a change', () => {
  assert.equal(d.fieldsChanged({ flag: false }, { flag: true }), true);
});
