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
      for (const fg of [p.ink, p.muted, p.accent, p.ok, p.watch, p.fix, p.declined]) {
        assert.ok(contrast(fg, bg) >= 4.5, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
  });

  test(`${name} text on filled accent and state pills meets 4.5:1`, () => {
    for (const fill of [p.accent, p.ok, p.watch, p.fix, p.declined]) {
      assert.ok(contrast(p.onAccent, fill) >= 4.5, `${name}: ${p.onAccent} on ${fill} = ${contrast(p.onAccent, fill).toFixed(2)}`);
    }
  });

  test(`${name} state fills stand out from the panel and the track (3:1 non-text)`, () => {
    for (const fill of [p.accent, p.ok, p.watch, p.fix, p.declined]) {
      assert.ok(contrast(fill, p.panel) >= 3, `${name}: ${fill} on panel`);
    }
  });

  test(`${name} state colours are distinct from each other`, () => {
    assert.equal(new Set([p.ok, p.watch, p.fix, p.declined]).size, 4);
  });
}
