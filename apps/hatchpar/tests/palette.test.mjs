import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dark, light } from '../src/ui/palette.ts';

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const text = [['ink', 'ground'], ['ink', 'card'], ['ink', 'press'], ['onInk', 'ink'], ['muted', 'ground'], ['muted', 'card'], ['ink', 'heatWash'], ['ink', 'readyWash'], ['ink', 'outWash'],
  ...['heat', 'ready', 'out'].flatMap((c) => [[c, 'ground'], [c, 'card'], [c, `${c}Wash`]])];
for (const [name, ink] of [['light', light], ['dark', dark]]) {
  test(`${name}: text is at least 4.5:1 and pans 3:1`, () => {
    for (const [fg, bg] of text) assert.ok(ratio(ink[fg], ink[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(ink[fg], ink[bg]).toFixed(2)}`);
    assert.ok(ratio(ink.steel, ink.card) >= 3, `steel ${ratio(ink.steel, ink.card).toFixed(2)}`);
  });
}
