import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyRoomFields, roomFieldsChanged, roomToFields } from '../src/domain/index.ts';
import { room } from './helpers.mjs';

const saved = () => roomToFields(room(), '.');

test('unchanged fields are not dirty', () => {
  const base = saved();
  assert.equal(roomFieldsChanged(base, saved()), false);
  assert.equal(roomFieldsChanged(emptyRoomFields('k', '', 2), emptyRoomFields('k2', '', 2)), false);
});

test('whitespace-only changes are not dirty', () => {
  const base = saved();
  assert.equal(roomFieldsChanged(base, { ...base, name: `  ${base.name} ` }), false);
  assert.equal(roomFieldsChanged(base, { ...base, labor: `${base.labor}  ` }), false);
  assert.equal(roomFieldsChanged(emptyRoomFields('k', '', 2), { ...emptyRoomFields('k', '', 2), labor: '  ' }), false);
});

test('a dimension change is dirty', () => {
  const base = saved();
  assert.equal(roomFieldsChanged(base, { ...base, length: '13' }), true);
  assert.equal(roomFieldsChanged(base, { ...base, height: '' }), true);
});

test('a coats change is dirty', () => {
  const base = saved();
  assert.equal(roomFieldsChanged(base, { ...base, surfaces: { ...base.surfaces, walls: { on: true, coats: 3 } } }), true);
  assert.equal(roomFieldsChanged(base, { ...base, surfaces: { ...base.surfaces, trim: { on: true, coats: 3 } } }), true);
});

test('an opening added, removed or edited is dirty', () => {
  const base = saved();
  const hatch = { key: 'x', label: 'Hatch', count: '1', area: '5' };
  assert.equal(roomFieldsChanged(base, { ...base, openings: [...base.openings, hatch] }), true);
  assert.equal(roomFieldsChanged(base, { ...base, openings: base.openings.slice(1) }), true);
  assert.equal(roomFieldsChanged(base, { ...base, openings: base.openings.map((o, i) => (i === 0 ? { ...o, count: '2' } : o)) }), true);
  assert.equal(roomFieldsChanged(base, { ...base, openings: [...base.openings].reverse() }), true);
});
