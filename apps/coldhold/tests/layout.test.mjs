import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLUMN,
  columnPadding,
  isShort,
  isSideways,
  isTiny,
  MARGIN,
  readoutSize,
  sideMargin,
} from '../src/ui/layout.ts';

test('a phone keeps the normal margin', () => {
  for (const width of [320, 375, 430, 760]) assert.equal(columnPadding(width, 0), MARGIN);
});

test('a tablet gets one centred column', () => {
  for (const width of [820, 1032, 1376]) assert.equal(width - 2 * columnPadding(width, 0), COLUMN);
});

test('a phone on its side puts the reading beside the keys; tablets and upright phones do not', () => {
  for (const [width, height] of [
    [667, 375],
    [844, 390],
    [956, 440],
    [914, 411],
  ])
    assert.equal(isSideways(width, height), true);
  for (const [width, height] of [
    [375, 667],
    [440, 956],
    [1376, 1032],
    [1032, 1376],
    [500, 480],
  ]) {
    assert.equal(isSideways(width, height), false);
  }
});

test('the reading tightens on short screens, by the height left between the system bars', () => {
  const small = {
    'iPhone SE': 647,
    'iPhone mini': 728,
    '360 x 740': 692,
    '360 x 780 with buttons': 708,
    'a phone on its side': 312,
  };
  for (const [name, usable] of Object.entries(small)) assert.equal(isShort(usable), true, name);
  for (const usable of [763, 752, 866, 1328]) assert.equal(isShort(usable), false, String(usable));
});

test('the number stays as large as the screen allows', () => {
  assert.deepEqual(
    [592, 647, 692, 763].map((usable) => readoutSize(usable, false)),
    [40, 52, 52, 68],
  );
  assert.equal(readoutSize(866, true), 52, 'large text already makes it bigger');
});

test('content stays clear of a camera cutout or a navigation bar at the side', () => {
  assert.equal(sideMargin(0), MARGIN);
  assert.ok(sideMargin(48) > 48);
  assert.ok(columnPadding(740, 48) > 48);
  assert.equal(
    columnPadding(1376, 48),
    columnPadding(1376, 0),
    'a centred column is clear of it already',
  );
});

test('only the smallest phones drop the decorative band during a recheck', () => {
  assert.equal(isTiny(640 - 24 - 48), true, '360 x 640 with navigation buttons');
  assert.equal(isTiny(667 - 20), false, 'iPhone SE');
  assert.equal(isTiny(740 - 24 - 48), false, '360 x 740 with navigation buttons');
  for (const usable of [500, 568, 609]) assert.equal(isShort(usable), true, 'tiny is always short as well');
});
