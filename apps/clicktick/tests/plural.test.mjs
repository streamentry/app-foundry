import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { plural } from '../src/i18n/plural.ts';

test('our plural table matches the CLDR categories Intl gives in Node', () => {
  for (const lang of ['ar', 'cs', 'sk', 'ru', 'uk', 'pl', 'ro', 'hr']) {
    const intl = new Intl.PluralRules(lang);
    for (let n = 0; n <= 250; n += 1) assert.equal(plural(lang, n), intl.select(n), `${lang} ${n}`);
  }
});

test('the app never calls Intl constructors that Hermes may lack', () => {
  const walk = (dir) => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const files = [...walk(fileURLToPath(new URL('../src', import.meta.url))), ...walk(fileURLToPath(new URL('../app', import.meta.url)))];
  for (const f of files) {
    const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.ok(!/new Intl\.(PluralRules|ListFormat|RelativeTimeFormat|Segmenter|DisplayNames)/.test(code), f);
  }
});
