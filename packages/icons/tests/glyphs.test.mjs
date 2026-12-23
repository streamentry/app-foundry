import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { GLYPHS } from '../src/glyphs.ts';
import { ICONS } from '../src/registry.ts';

const symbolsRoot = dirname(createRequire(import.meta.url).resolve('expo-symbols/package.json'));
const codes = JSON.parse(readFileSync(join(symbolsRoot, 'build/android/symbols.json'), 'utf8'));

test('every Android symbol has the glyph of the installed font', () => {
  for (const [name, { android }] of Object.entries(ICONS)) {
    assert.equal(
      GLYPHS[android],
      codes[android],
      `${name}: run "npm run glyphs -w @foundry/icons"`,
    );
  }
});

test('the table holds nothing the registry does not use', () => {
  const used = new Set(Object.values(ICONS).map(({ android }) => android));
  assert.deepEqual(
    Object.keys(GLYPHS).filter((symbol) => !used.has(symbol)),
    [],
  );
});
