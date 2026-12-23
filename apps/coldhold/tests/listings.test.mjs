import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { LANGUAGE_TAGS } from '../src/i18n/languages.ts';
import { APP_LANGUAGES, APPLE_LOCALES, LIMITS, listingProblems, localesIn, PLAY_ONLY, readListing } from './support/listing.mjs';

const english = readListing('apple', 'en-US');
const languageOf = (locale) => (locale === 'no' ? 'nb' : LANGUAGE_TAGS.includes(locale) ? locale : locale.split('-')[0]);

test('the App Store has a listing in all 50 of its languages', () => {
  assert.equal(APPLE_LOCALES.length, 50);
  assert.deepEqual(localesIn('apple'), [...APPLE_LOCALES].sort());
});

test('every app language has a listing, except the one neither store takes', () => {
  assert.equal(LANGUAGE_TAGS.length, APP_LANGUAGES);
  assert.deepEqual(localesIn('play'), [...PLAY_ONLY].sort());
  const covered = new Set([...APPLE_LOCALES, ...PLAY_ONLY].map(languageOf));
  assert.deepEqual(LANGUAGE_TAGS.filter((tag) => !covered.has(tag)), ['uz']);
  assert.deepEqual([...covered].filter((tag) => !LANGUAGE_TAGS.includes(tag)), [], 'a listing in a language the app does not speak');
});

for (const [store, locales] of [['apple', APPLE_LOCALES], ['play', PLAY_ONLY]]) {
  for (const locale of locales) {
    test(`${store} ${locale}: name, subtitle, keywords and texts are complete and fit`, () => {
      assert.deepEqual(listingProblems(locale, readListing(store, locale), english), []);
    });
  }
}

test('Google Play gets every listing it accepts, in the shape play-upload.mjs reads', () => {
  const play = createRequire(import.meta.url)('../store-locales.cjs');
  const main = JSON.parse(readFileSync(new URL('../store/play.json', import.meta.url), 'utf8'));
  assert.deepEqual(main, { title: english.title, shortDescription: english.playShort, fullDescription: english.description });
  assert.deepEqual(Object.keys(play).sort(), [...APPLE_LOCALES, ...PLAY_ONLY].filter((l) => l !== 'en-US' && l !== 'or-IN').sort());
  for (const [locale, l] of Object.entries(play)) {
    assert.ok(l.playTitle && l.playTitle.length <= LIMITS.title, locale);
    assert.ok(l.playShort && l.playShort.length <= LIMITS.playShort, locale);
    assert.ok(l.playFull && l.playFull.length <= LIMITS.description, locale);
  }
});
