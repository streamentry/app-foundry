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
const check = (name, fg, bg, min = 4.5) =>
  assert.ok(contrast(fg, bg) >= min, `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);

for (const [name, p] of [['light', LIGHT], ['dark', DARK]]) {
  test(`${name} palette meets WCAG AA for every text/background pair`, () => {
    for (const bg of [p.canvas, p.tile, p.tint]) {
      for (const fg of [p.ink, p.muted, p.overdue, p.today, p.upcoming, p.accent]) check(name, fg, bg);
    }
    check(`${name} button`, p.onAccent, p.accent);
    check(`${name} label strip`, p.onBand, p.band);
    check(`${name} label strip code`, p.bandMuted, p.band);
    check(`${name} snackbar`, p.onSnack, p.snack);
    check(`${name} snackbar action`, p.snackAction, p.snack);
  });

  test(`${name} palette colours are valid 6-digit hex`, () => {
    for (const [key, value] of Object.entries(p)) assert.match(value, /^#[0-9A-F]{6}$/, key);
  });
}
