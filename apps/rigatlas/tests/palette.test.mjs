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
  test(`${name} palette: every text colour meets WCAG AA on every surface`, () => {
    for (const bg of [p.canvas, p.paper, p.statusTint]) {
      for (const fg of [p.ink, p.muted, p.overdue, p.soon, p.ok, p.accent]) {
        assert.ok(contrast(fg, bg) >= AA, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    }
  });

  test(`${name} palette: filled controls, shields and odometer drums meet WCAG AA`, () => {
    const pairs = [
      ['button text', p.onAccent, p.accent],
      ['shield text on band', p.onAccent, p.shieldBand],
      ['drum digits', p.drumText, p.drum],
      ['selected chip', p.onAccent, p.accent],
    ];
    for (const [label, fg, bg] of pairs) {
      assert.ok(contrast(fg, bg) >= AA, `${name} ${label}: ${contrast(fg, bg).toFixed(2)}`);
    }
  });
}

test('every palette value is a 6-digit hex colour', () => {
  for (const p of [LIGHT, DARK]) for (const v of Object.values(p)) assert.match(v, /^#[0-9A-F]{6}$/);
});
