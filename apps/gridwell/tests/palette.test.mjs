import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dark, light } from '../src/palette.ts';

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

for (const [name, ink] of [['light', light], ['dark', dark]]) {
  test(`${name}: every text colour reads at 4.5:1 on every surface it sits on`, () => {
    for (const fg of ['graphite', 'pencil', 'faint', 'wrong']) {
      for (const bg of ['paper', 'sheet', 'select', 'peer', 'same']) {
        assert.ok(ratio(ink[fg], ink[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(ink[fg], ink[bg]).toFixed(2)}`);
      }
    }
    assert.ok(ratio(ink.onAccent, ink.accent) >= 4.5);
    assert.ok(ratio(ink.heavyRule, ink.sheet) >= 3, 'box rules are non-text UI: 3:1');
  });
}
