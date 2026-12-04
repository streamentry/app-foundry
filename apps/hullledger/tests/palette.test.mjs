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
const AA = 4.5;

for (const [name, p] of [['light', LIGHT], ['dark', DARK]]) {
  test(`${name}: every text colour meets WCAG AA on every surface`, () => {
    for (const bg of [p.canvas, p.paper, p.depth]) {
      for (const fg of [p.ink, p.muted, p.accent, p.overdue, p.soon, p.ahead]) {
        assert.ok(contrast(fg, bg) >= AA, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
  });
  test(`${name}: filled buttons and status tags meet WCAG AA`, () => {
    assert.ok(contrast(p.onAccent, p.accent) >= AA, `${name}: button text`);
    for (const fill of [p.overdue, p.soon, p.ahead, p.muted]) {
      assert.ok(contrast(p.onStatus, fill) >= AA, `${name}: ${p.onStatus} on ${fill} = ${contrast(p.onStatus, fill).toFixed(2)}`);
    }
  });
  test(`${name}: colours are well-formed hex`, () => {
    for (const v of Object.values(p)) assert.match(v, /^#[0-9A-F]{6}$/);
  });
}
