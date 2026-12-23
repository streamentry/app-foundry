import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dark, light } from '../src/ui/palette.ts';

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const [name, ink] of [['light', light], ['dark', dark]]) {
  test(`${name}: every text pair is at least 4.5:1`, () => {
    for (const [fg, bg] of [['ink', 'ground'], ['ink', 'label'], ['ink', 'press'], ['ink', 'bestWash'], ['ink', 'highWash'], ['onInk', 'ink'], ['muted', 'ground'],
      ['muted', 'label'], ['best', 'ground'], ['best', 'label'], ['best', 'bestWash'], ['high', 'ground'], ['high', 'label'], ['high', 'highWash']]) {
      assert.ok(ratio(ink[fg], ink[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(ink[fg], ink[bg]).toFixed(2)}`);
    }
  });
}
