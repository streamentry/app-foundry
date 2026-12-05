import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DARK, LIGHT } from '../src/ui/palette.ts';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [name, p] of [['light', LIGHT], ['dark', DARK]]) {
  test(`${name} palette meets WCAG AA (4.5:1) for every text/background pair`, () => {
    for (const bg of [p.canvas, p.panel, p.well]) {
      for (const fg of [p.ink, p.muted, p.accent, p.within, p.over, p.pending, p.void]) {
        assert.ok(contrast(fg, bg) >= 4.5, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
    assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `${name}: button text on accent`);
  });

  test(`${name} gauge fills and spines stand out from the panel and the track (3:1 non-text)`, () => {
    for (const fill of [p.ink, p.accent, p.within, p.over, p.pending, p.void]) {
      assert.ok(contrast(fill, p.panel) >= 3, `${name}: ${fill} on panel = ${contrast(fill, p.panel).toFixed(2)}`);
      assert.ok(contrast(fill, p.well) >= 3, `${name}: ${fill} on well = ${contrast(fill, p.well).toFixed(2)}`);
    }
  });
}
