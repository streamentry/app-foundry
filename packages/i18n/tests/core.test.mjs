import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkTranslation,
  createTranslator,
  interpolate,
  isRightToLeft,
  pickLanguage,
  pluralCategories,
  pluralCategory,
  requiredKeys,
} from '../src/core.ts';

const LANGUAGES = (
  'en af am ar az bg bn ca cs da de el es et eu fa fi fil fr gl gu he hi hr hu hy id is it ja ka kk km kn ko lo lt lv mk ml mn mr ms my ' +
  'nb ne nl pa pl pt-BR pt-PT ro ru si sk sl sq sr sv sw ta te th tr uk ur uz vi zh-Hans zh-Hant'
).split(' ');

test('pickLanguage matches exact tags, base languages, scripts, regions and old codes', () => {
  const pick = (...tags) => pickLanguage(tags, LANGUAGES);
  assert.equal(pick('fr-CA', 'en-US'), 'fr');
  assert.equal(pick('es_MX'), 'es');
  assert.equal(pick('pt'), 'pt-BR');
  assert.equal(pick('pt-BR'), 'pt-BR');
  assert.equal(pick('pt-PT'), 'pt-PT');
  assert.equal(pick('pt-AO'), 'pt-PT');
  assert.equal(pick('zh-Hans-CN'), 'zh-Hans');
  assert.equal(pick('zh-CN'), 'zh-Hans');
  assert.equal(pick('zh-TW'), 'zh-Hant');
  assert.equal(pick('zh-Hant-HK'), 'zh-Hant');
  assert.equal(pick('iw-IL'), 'he');
  assert.equal(pick('in-ID'), 'id');
  assert.equal(pick('nn-NO'), 'nb');
  assert.equal(pick('tl-PH'), 'fil');
  assert.equal(pick('sr-Latn-RS'), 'sr');
  assert.equal(pick('xx-YY', 'de-DE'), 'de');
  assert.equal(pick('xx'), 'en');
  assert.equal(pick(), 'en');
  assert.equal(pickLanguage(['zh-TW', 'ja-JP'], ['en', 'ja', 'zh-Hans']), 'ja');
});

test('right-to-left languages', () => {
  assert.deepEqual(LANGUAGES.filter(isRightToLeft), ['ar', 'fa', 'he', 'ur']);
});

test('interpolate fills known placeholders and keeps unknown ones', () => {
  assert.equal(interpolate('Due in {days} days', { days: 3 }), 'Due in 3 days');
  assert.equal(interpolate('Hi {name}', {}), 'Hi {name}');
});

test('plural rules agree with CLDR for every language and need no Intl.PluralRules', () => {
  const Rules = Intl.PluralRules;
  const expected = new Map(LANGUAGES.map((l) => [l, new Rules(l)]));
  Intl.PluralRules = undefined;
  try {
    for (const language of LANGUAGES) {
      for (let n = 0; n <= 250; n += 1)
        assert.equal(
          pluralCategory(language, n),
          expected.get(language).select(n),
          `${language} ${n}`,
        );
      assert.equal(pluralCategory(language, 1.5), 'other');
    }
  } finally {
    Intl.PluralRules = Rules;
  }
  assert.deepEqual(pluralCategories('ar'), ['zero', 'one', 'two', 'few', 'many', 'other']);
  assert.deepEqual(pluralCategories('ru'), ['one', 'few', 'many', 'other']);
  assert.deepEqual(pluralCategories('ja'), ['other']);
});

const en = {
  hello: 'Hello {name}',
  'items.one': '{count} item',
  'items.other': '{count} items',
  only: 'Only English',
};

test('translator pluralises and falls back to English', () => {
  const fr = createTranslator(
    en,
    {
      hello: 'Bonjour {name}',
      'items.one': '{count} élément',
      'items.other': '{count} éléments',
      only: 'Seul',
    },
    'fr',
  );
  assert.equal(fr.t('hello', { name: 'Ana' }), 'Bonjour Ana');
  assert.equal(fr.tn('items', 0), '0 élément');
  assert.equal(fr.tn('items', 5), '5 éléments');
  const ru = createTranslator(
    en,
    {
      'items.one': '{count} вещь',
      'items.few': '{count} вещи',
      'items.many': '{count} вещей',
      'items.other': '{count} вещи',
    },
    'ru',
  );
  assert.deepEqual(
    [1, 2, 5, 21].map((n) => ru.tn('items', n)),
    ['1 вещь', '2 вещи', '5 вещей', '21 вещь'],
  );
  assert.equal(ru.t('only'), 'Only English');
  const missing = createTranslator(en, null, 'de');
  assert.equal(missing.language, 'en');
  assert.equal(missing.tn('items', 1), '1 item');
});

test('requiredKeys lists the forms a language needs', () => {
  assert.deepEqual(requiredKeys(en, 'ja'), ['hello', 'items.other', 'only']);
  assert.deepEqual(requiredKeys(en, 'pl'), [
    'hello',
    'items.one',
    'items.few',
    'items.many',
    'items.other',
    'only',
  ]);
});

test('checkTranslation reports missing forms, extra keys, empty values and placeholder problems', () => {
  assert.deepEqual(
    checkTranslation(
      en,
      {
        hello: 'Hola {name}',
        'items.one': '{count} cosa',
        'items.other': '{count} cosas',
        only: 'x',
      },
      'es',
    ),
    [],
  );
  assert.deepEqual(
    checkTranslation(en, { hello: 'x {name}', 'items.other': '{count}', only: 'x' }, 'ja'),
    [],
  );
  const problems = checkTranslation(
    en,
    { hello: 'Hola {nombre}', 'items.other': '', 'items.one': 'una cosa', extra: 'x' },
    'es',
  ).join('\n');
  for (const part of [
    'extra key extra',
    'missing key only',
    'empty value for items.other',
    'placeholders in hello',
    'placeholders in items.one',
  ])
    assert.ok(problems.includes(part), part);
  assert.match(
    checkTranslation(
      en,
      { hello: '{name}', 'items.one': '{count}', 'items.other': '{count}', only: 'x' },
      'ru',
    ).join(),
    /missing key items\.few.*missing key items\.many/,
  );
  const ar = {
    hello: '{name}',
    'items.zero': 'لا',
    'items.one': 'واحد',
    'items.two': 'اثنان',
    'items.few': '{count}',
    'items.many': '{count}',
    'items.other': '{count}',
    only: 'x',
  };
  assert.deepEqual(checkTranslation(en, ar, 'ar'), []);
});
