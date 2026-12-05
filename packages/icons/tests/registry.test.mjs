import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { ICONS } from '../src/registry.ts';

const require = createRequire(import.meta.url);
const symbolsRoot = dirname(require.resolve('expo-symbols/package.json'));
const sfRoot = dirname(require.resolve('sf-symbols-typescript/package.json', { paths: [symbolsRoot] }));

const androidNames = new Set(Object.keys(JSON.parse(readFileSync(join(symbolsRoot, 'build/android/symbols.json'), 'utf8'))));
const sfTypes = readFileSync(join(sfRoot, 'dist/index.d.ts'), 'utf8');
const iosNames = new Set([...sfTypes.matchAll(/\|\s*'([a-z0-9.]+)'/g)].map((match) => match[1]));

test('the SF Symbols name list was read', () => {
  assert.ok(iosNames.size > 3000, `expected thousands of SF Symbols, found ${iosNames.size}`);
  assert.ok(androidNames.size > 2000, `expected thousands of Material Symbols, found ${androidNames.size}`);
});

for (const [name, symbol] of Object.entries(ICONS)) {
  test(`${name} maps to real platform symbols`, () => {
    assert.ok(iosNames.has(symbol.ios), `${name}: SF Symbol "${symbol.ios}" does not exist`);
    assert.ok(androidNames.has(symbol.android), `${name}: Material Symbol "${symbol.android}" does not exist`);
  });
}
