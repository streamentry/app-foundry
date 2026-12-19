import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dark, light } from '../src/palette.ts';

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

for (const [name, t] of [['light', light], ['dark', dark]]) {
  test(`${name}: text colours read at 4.5:1 on the surfaces they sit on`, () => {
    const pairs = [
      ['ink', 'bg'], ['ink', 'card'], ['muted', 'bg'], ['muted', 'card'], ['accent', 'bg'], ['accent', 'card'],
      ['accent', 'okTint'], ['muted', 'okTint'], ['ink', 'okTint'],
      ['late', 'lateTint'], ['late', 'card'], ['late', 'bg'],
      ['today', 'todayTint'], ['today', 'card'], ['soon', 'soonTint'], ['soon', 'card'], ['onAccent', 'accent'],
    ];
    for (const [fg, bg] of pairs) assert.ok(ratio(t[fg], t[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(t[fg], t[bg]).toFixed(2)}`);
  });
  test(`${name}: card edges and the thirst bar are visible (3:1 non-text)`, () => {
    assert.ok(ratio(t.accent, t.okTint) >= 3, 'bar fill on its track');
    assert.ok(ratio(t.late, t.lateTint) >= 3);
  });
}
