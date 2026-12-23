import assert from 'node:assert/strict';
import test from 'node:test';
import { fullDate, longDate, usableLocale } from '../src/domain/display.ts';
import { LANGUAGE_TAGS } from '../src/i18n/languages.ts';

/** Android's engine: a tag outside its list resolves to the device's language, whatever language was asked for. */
const android = (tag) =>
  ['de', 'de-DE', 'en', 'en-GB', 'vi', 'zh-Hans', 'zh-Hant', 'es', 'es-US', 'fil'].includes(tag)
    ? tag
    : 'en-GB';
/** iOS keeps the language and the region it was given. */
const ios = (tag) => tag;

test('a region the engine does not know with this language is dropped, not the language', () => {
  assert.equal(usableLocale('de-GB', android), 'de');
  assert.equal(usableLocale('vi-US', android), 'vi');
  assert.equal(usableLocale('zh-Hant-US', android), 'zh-Hant');
  assert.equal(usableLocale('fil-419', android), 'fil');
});

test('a region the engine knows stays, because it sets the order of day and month', () => {
  assert.equal(usableLocale('de-DE', android), 'de-DE');
  assert.equal(usableLocale('es-US', android), 'es-US');
  assert.equal(usableLocale('de-GB', ios), 'de-GB');
  assert.equal(usableLocale('zh-Hant-US', ios), 'zh-Hant-US');
});

test('a phone that writes the same language in another script does not change the script', () => {
  assert.equal(
    usableLocale('zh-Hant-CN', () => 'zh-Hans-CN'),
    'zh-Hant',
  );
  assert.equal(
    usableLocale('sr-US', () => 'sr-Latn-RS'),
    'sr',
  );
});

test('an engine that throws on a tag gets the language alone', () => {
  assert.equal(
    usableLocale('de-GB', () => {
      throw new RangeError('bad tag');
    }),
    'de',
  );
});

test('dates use the app language with any region', () => {
  const at = (locale) => longDate('2026-12-23', { locale, hour24: true });
  assert.equal(at('de-GB'), 'Mittwoch, 23. Dezember');
  assert.equal(at('en-US'), 'Wednesday, December 23');
  for (const tag of LANGUAGE_TAGS) {
    assert.match(
      fullDate('2026-12-23', { locale: `${tag}-US`, hour24: true }),
      /2026/,
      `${tag}: Gregorian year in Latin digits`,
    );
  }
});
