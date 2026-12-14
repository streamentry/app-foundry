import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONSENT_KEY, createConsentController, readConsent } from '../src/consent.ts';
import { memoryStorage } from './helpers.mjs';

test('consent is unset by default, which is not consent', () => {
  const storage = memoryStorage();
  assert.equal(readConsent(storage), 'unset');
  assert.equal(createConsentController(storage).get(), 'unset');
  assert.equal(storage.map.size, 0, 'reading consent writes nothing');
});

test('only the exact string granted counts as consent', () => {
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

test('a storage failure leaves consent off', () => {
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
  assert.equal(controller.get(), 'unset');
  assert.doesNotThrow(() => controller.set(true));
  assert.equal(controller.get(), 'unset', 'an unsaved grant is not a grant');
});
