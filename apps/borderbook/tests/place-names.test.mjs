import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACE_CODES } from '../src/domain/places.ts';
import { PLACE_NAMES_EN, englishPlaceName } from '../src/domain/placeNames.ts';

test('every place code has a non-empty English name that is not the code itself', () => {
  for (const code of PLACE_CODES) {
    const name = englishPlaceName(code);
    assert.ok(name.trim().length > 0, `${code} has an empty name`);
    assert.notEqual(name, code, `${code} falls back to its code`);
    assert.ok(Object.hasOwn(PLACE_NAMES_EN, code), `${code} is missing from PLACE_NAMES_EN`);
  }
});

test('the name table has no entries beyond PLACE_CODES', () => {
  const known = new Set(PLACE_CODES);
  for (const code of Object.keys(PLACE_NAMES_EN)) assert.ok(known.has(code), `${code} is not a place code`);
});

test('English place names are unique', () => {
  const names = PLACE_CODES.map(englishPlaceName);
  assert.equal(new Set(names).size, names.length);
});

test('spot-check common places', () => {
  assert.equal(englishPlaceName('ES'), 'Spain');
  assert.equal(englishPlaceName('GB'), 'United Kingdom');
  assert.equal(englishPlaceName('TH'), 'Thailand');
  assert.equal(englishPlaceName('PT'), 'Portugal');
  assert.equal(englishPlaceName('FR'), 'France');
});

test('an unknown code returns itself', () => {
  assert.equal(englishPlaceName('ZZ'), 'ZZ');
  assert.equal(englishPlaceName('constructor'), 'constructor');
});
