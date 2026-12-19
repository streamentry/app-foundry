import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONSENT_KEY, consentAllows, createConsentController, readConsent } from '../src/consent.ts';
import { memoryStorage } from './helpers.mjs';

test('default-on policy: an untouched switch is unset, and unset allows collection', () => {
  // Owner decision 2026-12-19: on by default with an off switch in Settings.
  const storage = memoryStorage();
  assert.equal(readConsent(storage), 'unset');
  assert.equal(createConsentController(storage).get(), 'unset');
  assert.equal(consentAllows('unset'), true);
  assert.equal(storage.map.size, 0, 'reading consent writes nothing');
});

test('only an explicit off stops collection', () => {
  assert.equal(consentAllows('denied'), false);
  assert.equal(consentAllows('granted'), true);
});

test('only the exact stored words are read; anything else is the untouched default', () => {
  for (const junk of ['true', '1', 'GRANTED', 'yes', '', ' granted']) {
    assert.equal(readConsent(memoryStorage({ [CONSENT_KEY]: junk })), 'unset', junk);
  }
  assert.equal(readConsent(memoryStorage({ [CONSENT_KEY]: 'granted' })), 'granted');
  assert.equal(readConsent(memoryStorage({ [CONSENT_KEY]: 'denied' })), 'denied');
});

test('set persists across controllers and notifies subscribers once per change', () => {
  const storage = memoryStorage();
  const a = createConsentController(storage);
  const seen = [];
  const stop = a.subscribe(() => seen.push(a.get()));
  a.set(true);
  a.set(true);
  a.set(false);
  assert.deepEqual(seen, ['granted', 'denied']);
  stop();
  a.set(true);
  assert.deepEqual(seen, ['granted', 'denied']);
  assert.equal(createConsentController(storage).get(), 'granted');
});

test('a storage read failure counts as off, so an unreadable choice never collects', () => {
  const broken = {
    get: () => {
      throw new Error('io');
    },
    set: () => {
      throw new Error('io');
    },
    remove: () => {},
  };
  const controller = createConsentController(broken);
  assert.equal(controller.get(), 'denied');
  assert.equal(consentAllows(controller.get()), false);
  assert.doesNotThrow(() => controller.set(true));
  assert.equal(controller.get(), 'denied', 'an unsaved change does not change the state');
});
