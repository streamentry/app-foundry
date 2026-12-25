import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { day, looks, night } from '../src/ui/palette.ts';
import { paneSize, scrollFor, zoomAfter, ZOOMS } from '../src/board/size.ts';

const light = (hex) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [name, p] of Object.entries({ day, night })) {
  test(`${name}: print can be read on every ground it stands on`, () => {
    const pairs = [
      ...['ink', 'soft', 'chalk', 'warn', 'good'].flatMap((t) => [
        [t, 'film'],
        [t, 'sheet'],
      ]),
      ['ink', 'press'],
      ['etched', 'glass'],
      ['onchalk', 'chalk'],
    ];
    for (const [text, ground] of pairs)
      assert.ok(
        contrast(p[text], p[ground]) >= 4.5,
        `${text} on ${ground}: ${contrast(p[text], p[ground])}`,
      );
  });
  test(`${name}: shapes stand out: panes, outlines, the next place and the marks of strings`, () => {
    for (const shape of ['glass', 'soft', 'chalk'])
      assert.ok(contrast(p[shape], p.film) >= 3, `${shape}: ${contrast(p[shape], p.film)}`);
    for (const tone of p.tones) assert.ok(contrast(tone, p.sheet) >= 3, tone);
  });
}

test('26 strings are 26 pairs of tone and shape', () => {
  const pairs = Array.from({ length: 26 }, (_, i) => JSON.stringify(looks(day, i)));
  assert.equal(new Set(pairs).size, 26);
});

test('the design brief and the code name the same colours', () => {
  const brief = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  for (const token of Object.keys(day).filter((t) => t !== 'tones')) {
    const row = brief.match(new RegExp(`\\| ${token}\\s+\\| (#\\w{6})\\s+\\| (#\\w{6})`));
    assert.deepEqual(row?.slice(1), [day[token], night[token]], token);
  }
});

test('a pane is never smaller than a touch target and grows with large print', () => {
  for (const lay of ['portrait', 'landscape'])
    ZOOMS.forEach((_, zoom) => {
      const { width, height } = paneSize(lay, zoom, 0.8);
      assert.ok(width >= 48 && height >= 48);
      assert.ok(paneSize(lay, zoom, 3).width > width);
    });
});

test('a pinch settles on the nearest size and stays within the sizes there are', () => {
  assert.equal(zoomAfter(0, 1.02), 0);
  assert.equal(zoomAfter(0, 1.6), 2);
  assert.equal(zoomAfter(3, 0.1), 0);
  assert.equal(zoomAfter(1, 9), 3);
});

test('scrolling brings a pane to the middle and stops at the edges', () => {
  assert.equal(scrollFor(0, 48, 10, 300), 0);
  assert.equal(scrollFor(9, 48, 10, 300), 10 * 51 - 3 - 300);
  assert.equal(scrollFor(5, 48, 10, 300), 5 * 51 + 24 - 150);
  assert.equal(scrollFor(2, 48, 3, 300), 0, 'a small face does not scroll');
});
