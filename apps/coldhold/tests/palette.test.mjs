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
      for (const fg of [p.ink, p.muted, p.cold, p.hot, p.ok, p.out, p.due, p.accent]) {
        assert.ok(contrast(fg, bg) >= 4.5, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
    for (const [fg, soft] of [[p.cold, p.coldSoft], [p.hot, p.hotSoft], [p.ok, p.okSoft], [p.out, p.outSoft], [p.due, p.dueSoft]]) {
      assert.ok(contrast(fg, soft) >= 4.5, `${name}: ${fg} on ${soft} = ${contrast(fg, soft).toFixed(2)}`);
      assert.ok(contrast(p.ink, soft) >= 7, `${name}: ink on ${soft}`);
    }
    assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `${name}: button text on accent`);
  });

  test(`${name} band scale colours stand out from the well (3:1 non-text)`, () => {
    for (const fill of [p.ok, p.out, p.ink]) {
      assert.ok(contrast(fill, p.well) >= 3, `${name}: ${fill} on well`);
    }
  });
}
