import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DAY, FINDER, NIGHT } from '../src/pieces/tint.ts';

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const light = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => channel(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('text and meaningful edges have enough contrast in both themes', () => {
  for (const [name, t] of [
    ['day', DAY],
    ['night', NIGHT],
  ]) {
    for (const ground of ['ground', 'sheet']) {
      for (const text of ['ink', 'dim', 'out', 'back', 'alert', 'good'])
        assert.ok(contrast(t[text], t[ground]) >= 4.5, `${name} ${text} on ${ground}`);
      assert.ok(contrast(t.edge, t[ground]) >= 3, `${name} edge on ${ground}`);
    }
    assert.ok(contrast(t.onfill, t.fill) >= 7, name);
  }
  assert.ok(contrast(FINDER.text, FINDER.ground) >= 7);
  assert.ok(contrast(FINDER.dim, FINDER.ground) >= 7);
  assert.ok(contrast(FINDER.ghost, FINDER.ground) >= 4.5);
});

test('what lies on the black of the finder can be read there, whatever the theme', () => {
  assert.ok(contrast(FINDER.fill, FINDER.ground) >= 3, 'the button against the ground');
  assert.ok(contrast(FINDER.onfill, FINDER.fill) >= 4.5, 'the words on the button');
  for (const words of ['text', 'dim'])
    assert.ok(contrast(FINDER[words], FINDER.frame) >= 4.5, words);
});

test('DESIGN.md and the code name the same colors', () => {
  const design = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  for (const token of Object.keys(DAY)) {
    const row = design.match(new RegExp(`^\\| ${token} +\\| (#\\w{6}) \\| (#\\w{6}) `, 'm'));
    assert.deepEqual(row?.slice(1), [DAY[token], NIGHT[token]], token);
  }
});
