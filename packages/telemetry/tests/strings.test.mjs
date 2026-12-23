import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SWITCH_TEXT, switchLocale, switchText } from '../src/strings.ts';

// The languages the localized Foundry apps ship (flipdeck, gridwell, swapscale, coldhold). The switch must
// read naturally in each of them, because it is on by default and people need to find it.
const APP_LOCALES = [
  'en',
  'ar',
  'ca',
  'cs',
  'da',
  'de',
  'el',
  'es',
  'fi',
  'fr',
  'he',
  'hi',
  'hr',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'ms',
  'nb',
  'nl',
  'pl',
  'pt-BR',
  'pt-PT',
  'ro',
  'ru',
  'sk',
  'sv',
  'th',
  'tr',
  'uk',
  'vi',
  'zh-Hans',
  'zh-Hant',
  'af',
  'am',
  'az',
  'bg',
  'bn',
  'et',
  'eu',
  'fa',
  'fil',
  'gl',
  'gu',
  'hy',
  'is',
  'ka',
  'kk',
  'km',
  'kn',
  'lo',
  'lt',
  'lv',
  'mk',
  'ml',
  'mn',
  'mr',
  'my',
  'ne',
  'or',
  'pa',
  'si',
  'sl',
  'sq',
  'sr',
  'sw',
  'ta',
  'te',
  'ur',
  'uz',
];

test('the switch has a title and caption in every app language', () => {
  assert.deepEqual(Object.keys(SWITCH_TEXT).sort(), [...APP_LOCALES].sort());
  for (const [locale, text] of Object.entries(SWITCH_TEXT)) {
    assert.ok(text.title.trim().length > 0, `${locale} title`);
    assert.ok(text.caption.trim().length > 0, `${locale} caption`);
    assert.ok(text.title.length <= 60, `${locale} title fits one or two lines`);
  }
});

test('the English text names the setting the privacy pages point to', () => {
  assert.equal(SWITCH_TEXT.en.title, 'Share anonymous usage statistics');
  assert.match(SWITCH_TEXT.en.caption, /Never the content you enter/);
});

test('no translation is an untranslated copy of the English', () => {
  for (const locale of APP_LOCALES.filter((l) => l !== 'en')) {
    assert.notEqual(SWITCH_TEXT[locale].title, SWITCH_TEXT.en.title, locale);
    assert.notEqual(SWITCH_TEXT[locale].caption, SWITCH_TEXT.en.caption, locale);
  }
});

test('device tags map to the right language, English otherwise', () => {
  assert.equal(switchLocale('de-AT'), 'de');
  assert.equal(switchLocale('pt_PT'), 'pt-PT');
  assert.equal(switchLocale('pt-BR'), 'pt-BR');
  assert.equal(switchLocale('pt'), 'pt-BR');
  assert.equal(switchLocale('zh-Hant-TW'), 'zh-Hant');
  assert.equal(switchLocale('zh-HK'), 'zh-Hant');
  assert.equal(switchLocale('zh-CN'), 'zh-Hans');
  assert.equal(switchLocale('iw-IL'), 'he');
  assert.equal(switchLocale('no'), 'nb');
  assert.equal(switchLocale('xx-YY'), 'en');
  assert.equal(switchLocale(undefined), 'en');
  assert.equal(switchLocale(''), 'en');
  assert.equal(switchText('fr-CA').title, SWITCH_TEXT.fr.title);
});
