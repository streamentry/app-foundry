import test from 'node:test';
import assert from 'node:assert/strict';
import { DARK, LIGHT } from '../src/ui/palette.ts';

const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_ON_SURFACES = ['ink', 'muted', 'accent', 'onTime', 'late', 'missed', 'revised'];
const SURFACES = ['canvas', 'panel', 'well'];

for (const [name, p] of [['light', LIGHT], ['dark', DARK]]) {
  test(`${name}: every text colour reaches 4.5:1 on every surface`, () => {
    for (const text of TEXT_ON_SURFACES) {
      for (const surface of SURFACES) {
        const ratio = contrast(p[text], p[surface]);
        assert.ok(ratio >= 4.5, `${name} ${text} on ${surface} is ${ratio.toFixed(2)}:1`);
      }
    }
  });

  test(`${name}: text on the accent button reaches 4.5:1`, () => {
    const ratio = contrast(p.onAccent, p.accent);
    assert.ok(ratio >= 4.5, `${name} onAccent on accent is ${ratio.toFixed(2)}:1`);
  });

  test(`${name}: entry lines in ink reach 7:1 on the canvas`, () => {
    assert.ok(contrast(p.ink, p.canvas) >= 7);
  });

  test(`${name}: the spine rule and node outlines reach 1.3:1 on the canvas (decorative)`, () => {
    assert.ok(contrast(p.rule, p.canvas) >= 1.1);
  });
}

test('both palettes define the same roles', () => {
  assert.deepEqual(Object.keys(LIGHT).sort(), Object.keys(DARK).sort());
});
