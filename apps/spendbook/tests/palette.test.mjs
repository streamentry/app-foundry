import test from 'node:test';
import assert from 'node:assert/strict';
import { dark, light } from '../src/palette.ts';

const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const [name, t] of [['light', light], ['dark', dark]]) {
  test(`${name}: text and key colours meet contrast`, () => {
    const pairs = [['ink', 'bg'], ['ink', 'card'], ['muted', 'bg'], ['muted', 'card'], ['accent', 'bg'], ['accent', 'card'], ['accent', 'okTint'], ['muted', 'okTint'], ['onAccent', 'accent'], ['warn', 'card'], ['warn', 'bg'], ['warn', 'warnTint']];
    for (const [f, b] of pairs) assert.ok(ratio(t[f], t[b]) >= 4.5, `${name} ${f} on ${b}: ${ratio(t[f], t[b]).toFixed(2)}`);
    assert.ok(ratio(t.accent, t.track) >= 3, `${name} bar on track`);
    assert.ok(ratio(t.warn, t.track) >= 3, `${name} over-budget bar on track`);
  });
}
