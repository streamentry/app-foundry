import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dark, light } from '../src/palette.ts';

const luminance = (hex) => {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [name, ink] of Object.entries({ light, dark })) {
  test(`${name} theme keeps every text and pencil role at WCAG AA contrast`, () => {
    const pairs = [
      ['graphite on sheet', ink.graphite, ink.sheet],
      ['graphite on paper', ink.graphite, ink.paper],
      ['graphite on selection', ink.graphite, ink.select],
      ['graphite on peer', ink.graphite, ink.peer],
      ['graphite on matching digit', ink.graphite, ink.same],
      ['faint on sheet', ink.faint, ink.sheet],
      ['faint on paper', ink.faint, ink.paper],
      ['pencil on sheet', ink.pencil, ink.sheet],
      ['pencil on paper', ink.pencil, ink.paper],
      ['pencil on selection', ink.pencil, ink.select],
      ['pencil on matching digit', ink.pencil, ink.same],
      ['mistake on sheet', ink.wrong, ink.sheet],
      ['mistake on paper', ink.wrong, ink.paper],
      ['onAccent on accent', ink.onAccent, ink.accent],
    ];
    for (const [label, fg, bg] of pairs) {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= 4.5, `${name}: ${label} is ${ratio.toFixed(2)}:1, below 4.5:1`);
    }
  });
}
