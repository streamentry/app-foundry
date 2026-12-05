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
      for (const fg of [p.ink, p.muted, p.accent, p.ok, p.soon, p.overdue]) {
        assert.ok(contrast(fg, bg) >= 4.5, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
    assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `${name}: button text on accent`);
  });

  test(`${name} status bars and the accent stand out from the panel (3:1 non-text)`, () => {
    for (const fill of [p.accent, p.ok, p.soon, p.overdue]) {
      assert.ok(contrast(fill, p.panel) >= 3, `${name}: ${fill} on panel`);
    }
  });

  test(`${name} hairlines are visible but quieter than text`, () => {
    assert.ok(contrast(p.rule, p.canvas) >= 1.2, `${name}: rule on canvas`);
    assert.ok(contrast(p.rule, p.canvas) < contrast(p.muted, p.canvas));
  });
}

test('light and dark palettes define the same keys with valid hex colours', () => {
  assert.deepEqual(Object.keys(LIGHT).sort(), Object.keys(DARK).sort());
  for (const v of [...Object.values(LIGHT), ...Object.values(DARK)]) assert.match(v, /^#[0-9A-F]{6}$/);
});
