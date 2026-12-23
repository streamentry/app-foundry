/** Writes src/glyphs.ts: the character in the Material Symbols font for every symbol the registry uses. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { ICONS } from '../src/registry.ts';

const symbolsRoot = dirname(createRequire(import.meta.url).resolve('expo-symbols/package.json'));
const codes = JSON.parse(readFileSync(join(symbolsRoot, 'build/android/symbols.json'), 'utf8'));
const names = [...new Set(Object.values(ICONS).map(({ android }) => android))].sort();
const rows = names.map((name) => {
  if (!codes[name]) throw new Error(`"${name}" is not a Material Symbol`);
  return `  ${name}: ${codes[name]},`;
});

writeFileSync(
  new URL('../src/glyphs.ts', import.meta.url),
  `/** Made by "npm run glyphs". Material Symbols name to its character in the font; expo-symbols does not export this. */
export const GLYPHS: Readonly<Record<string, number>> = {
${rows.join('\n')}
};
`,
);
