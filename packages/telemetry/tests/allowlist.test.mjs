import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isAllowedEventName,
  normalizeAppId,
  sanitizeLocale,
  sanitizeMetadataValue,
  sanitizeProps,
} from '../src/allowlist.ts';

test('built-in lifecycle names are always allowed; app names only when registered', () => {
  const registered = new Set(['export_used']);
  for (const name of ['first_open', 'session_start', 'active_day', 'session_end']) {
    assert.equal(isAllowedEventName(name, registered), true, name);
  }
  assert.equal(isAllowedEventName('export_used', registered), true);
  assert.equal(isAllowedEventName('delete_record', registered), false);
  assert.equal(
    isAllowedEventName('purchase_completed', registered),
    false,
    'no revenue events from utility apps',
  );
});

test('a registered name must still be a bounded identifier', () => {
  const registered = new Set(['has space', 'x'.repeat(65), '', 'ok_name']);
  assert.equal(isAllowedEventName('has space', registered), false);
  assert.equal(isAllowedEventName('x'.repeat(65), registered), false);
  assert.equal(isAllowedEventName('', registered), false);
  assert.equal(isAllowedEventName('ok_name', registered), true);
});

test('props keep only allowlisted keys with bounded identifier values', () => {
  const out = sanitizeProps({
    feature: 'csv',
    source: 'settings',
    result: 'ok',
    step: 3,
    duration_seconds: 12.5,
    flag: true,
    note: 'my private note',
    title: 'Quarterly invoice',
    amount_minor: 1999,
    currency: 'USD',
    transaction_id: 'abc',
  });
  assert.deepEqual(out, {
    feature: 'csv',
    source: 'settings',
    result: 'ok',
    step: 3,
    duration_seconds: 12.5,
  });
});

test('free text, long strings, non-finite numbers and objects are dropped', () => {
  assert.deepEqual(sanitizeProps({ feature: 'two words' }), {});
  assert.deepEqual(sanitizeProps({ feature: 'a'.repeat(65) }), {});
  assert.deepEqual(
    sanitizeProps({ feature: 'user@example.com' }),
    {},
    'at sign is not an identifier character',
  );
  assert.deepEqual(
    sanitizeProps({ step: Number.NaN, duration_ms: Infinity, dropped_count: 1e13 }),
    {},
  );
  assert.deepEqual(
    sanitizeProps({ feature: { nested: 'x' }, reason: ['a'], result: null, source: undefined }),
    {},
  );
});

test('at most eight props are kept', () => {
  const props = {
    feature: 'a',
    source: 'b',
    result: 'c',
    reason: 'd',
    step: 1,
    error_code: 'e',
    duration_seconds: 2,
    duration_ms: 3,
    dropped_count: 4,
  };
  assert.equal(Object.keys(sanitizeProps(props)).length, 8);
  assert.deepEqual(sanitizeProps({ result: 'ok' }), { result: 'ok' });
});

test('props helper never mutates its input and tolerates non-objects', () => {
  const input = Object.freeze({ feature: 'csv', note: 'x' });
  assert.deepEqual(sanitizeProps(input), { feature: 'csv' });
  assert.deepEqual(sanitizeProps(undefined), {});
  assert.deepEqual(sanitizeProps(null), {});
  assert.deepEqual(sanitizeProps('text'), {});
});

test('app id is lowercased and validated like the service', () => {
  assert.equal(normalizeAppId('App.Runlumi.TiniApps.RigAtlas'), 'app.runlumi.tiniapps.rigatlas');
  assert.equal(normalizeAppId('  app.x  '), null, 'no whitespace');
  assert.equal(normalizeAppId(''), null);
  assert.equal(normalizeAppId(undefined), null);
  assert.equal(normalizeAppId('-leading'), null);
  assert.equal(normalizeAppId('a'.repeat(129)), null);
  assert.equal(normalizeAppId('a'.repeat(128)), 'a'.repeat(128));
});

test('metadata values must be bounded identifiers', () => {
  assert.equal(sanitizeMetadataValue('1.2.3'), '1.2.3');
  assert.equal(sanitizeMetadataValue('18.1'), '18.1');
  assert.equal(sanitizeMetadataValue('iPhone 15 Pro'), undefined);
  assert.equal(sanitizeMetadataValue(35), '35');
  assert.equal(sanitizeMetadataValue(undefined), undefined);
});

test('locale is normalised to the service pattern', () => {
  assert.equal(sanitizeLocale('en_US'), 'en-US');
  assert.equal(sanitizeLocale('pt-BR'), 'pt-BR');
  assert.equal(sanitizeLocale('x'.repeat(25)), undefined);
  assert.equal(sanitizeLocale('en US'), undefined);
  assert.equal(sanitizeLocale(undefined), undefined);
});
