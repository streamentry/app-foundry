import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handBack, handBackDelay } from '../src/domain/typing.ts';

test('while someone types, the field keeps the text it was last given', () => {
  // "1" then "10" arrive from the keyboard: neither may be written back, or waiting keys are lost.
  assert.deepEqual(handBack({ value: '1', typed: '1', given: '' }), { defaultValue: '' });
  assert.deepEqual(handBack({ value: '10', typed: '10', given: '' }), { defaultValue: '' });
  assert.ok(handBackDelay({ value: '10', typed: '10', given: '' }) >= 300);
});

test('text the app sets goes to the field at once', () => {
  assert.deepEqual(handBack({ value: '10 lb', typed: '10', given: '' }), { value: '10 lb' });
  assert.equal(handBackDelay({ value: '10 lb', typed: '10', given: '' }), 0);
});

test('the app can set the same text again after an edit', () => {
  assert.deepEqual(handBack({ value: '10 lb', typed: '1 lb', given: '10 lb' }), { value: '10 lb' });
});

test('once typing has settled the field holds the real text, so a theme change redraws it', () => {
  assert.deepEqual(handBack({ value: '10', typed: '10', given: '10' }), { value: '10' });
  assert.equal(handBackDelay({ value: '10', typed: '10', given: '10' }), null);
});
