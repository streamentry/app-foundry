import test from 'node:test';
import assert from 'node:assert/strict';
import {
  carry,
  fitBox,
  flagAt,
  FLAG_LIFT,
  GRID,
  MOST_ZOOM,
  nearest,
  settle,
  STILL,
  toHole,
  toSpot,
  zoomAt,
} from '../src/yard/spot.ts';

const PHOTO = { w: 2048, h: 1536 };
const HOLES = [
  { w: 320, h: 480 },
  { w: 393, h: 640 },
  { w: 852, h: 393 },
  { w: 1366, h: 900 },
];
const FRAMES = [STILL, { x: -40, y: -90, k: 1.7 }, { x: -900, y: -500, k: 6 }];

test('a flag keeps its place in the picture on every screen, turned or zoomed', () => {
  for (const hole of HOLES) {
    const box = fitBox(PHOTO, hole);
    for (const raw of FRAMES) {
      const frame = settle(raw, box, hole);
      for (const spot of [
        { u: 0, v: 0 },
        { u: GRID, v: GRID },
        { u: 1, v: 9999 },
        { u: 3333, v: 6667 },
      ]) {
        const back = toSpot(toHole(spot, box, frame), box, frame);
        assert.deepEqual(back, spot, JSON.stringify({ hole, frame, spot }));
      }
    }
  }
});

test('the whole picture is in the hole, centered, with its own shape', () => {
  for (const hole of HOLES) {
    const box = fitBox(PHOTO, hole);
    assert.ok(box.w <= hole.w + 1e-9 && box.h <= hole.h + 1e-9);
    assert.ok(Math.abs(box.w / box.h - PHOTO.w / PHOTO.h) < 1e-9);
    assert.ok(Math.abs(box.left * 2 + box.w - hole.w) < 1e-9);
    assert.ok(Math.abs(box.top * 2 + box.h - hole.h) < 1e-9);
  }
});

test('a tap beside the picture is no spot', () => {
  const hole = { w: 400, h: 800 };
  const box = fitBox(PHOTO, hole);
  assert.equal(toSpot({ x: 200, y: box.top - 5 }, box, STILL), null);
  assert.equal(toSpot({ x: 200, y: box.top + box.h + 5 }, box, STILL), null);
  assert.equal(toSpot({ x: Number.NaN, y: 1 }, box, STILL), null);
  assert.deepEqual(toSpot({ x: 0, y: box.top }, box, STILL), { u: 0, v: 0 });
});

test('zooming keeps what is under the fingers under the fingers', () => {
  const hole = { w: 400, h: 300 };
  const box = fitBox(PHOTO, hole);
  const finger = { x: 210, y: 140 };
  const before = toSpot(finger, box, STILL);
  const zoomed = zoomAt(STILL, finger, 3, box, hole);
  assert.equal(zoomed.k, 3);
  const after = toSpot(finger, box, zoomed);
  assert.ok(Math.abs(after.u - before.u) <= 1 && Math.abs(after.v - before.v) <= 1);
});

test('zoom has two ends and the picture cannot be lost off the edge', () => {
  const hole = { w: 400, h: 300 };
  const box = fitBox(PHOTO, hole);
  assert.equal(zoomAt(STILL, { x: 0, y: 0 }, 99, box, hole).k, MOST_ZOOM);
  assert.deepEqual(zoomAt({ x: -50, y: -50, k: 1.2 }, { x: 9, y: 9 }, 0.01, box, hole), STILL);
  for (const far of [1e6, -1e6]) {
    const f = settle({ x: far, y: far, k: 2 }, box, hole);
    const tl = toHole({ u: 0, v: 0 }, box, f);
    const br = toHole({ u: GRID, v: GRID }, box, f);
    assert.ok(
      tl.x <= 0 && br.x >= hole.w && tl.y <= 0 && br.y >= hole.h,
      JSON.stringify({ tl, br }),
    );
  }
});

test('a carried flag stays in the picture and follows the finger at any zoom', () => {
  const hole = { w: 400, h: 300 };
  const box = fitBox(PHOTO, hole);
  assert.deepEqual(carry({ u: 5000, v: 5000 }, { x: 1e5, y: -1e5 }, box, STILL), { u: GRID, v: 0 });
  const twice = { x: 0, y: 0, k: 2 };
  assert.deepEqual(carry({ u: 5000, v: 5000 }, { x: box.w / 5, y: 0 }, box, twice), {
    u: 6000,
    v: 5000,
  });
});

test('a touch finds the nearest flag within reach, and none beyond it', () => {
  const hole = { w: 400, h: 300 };
  const box = fitBox(PHOTO, hole);
  const spots = [
    { u: 5000, v: 5000 },
    { u: 5500, v: 5000 },
  ];
  assert.equal(nearest(spots, { x: 216, y: 150 }, box, STILL, 24), 1);
  assert.equal(nearest(spots, { x: 203, y: 150 }, box, STILL, 24), 0);
  assert.equal(nearest(spots, { x: 100, y: 150 }, box, STILL, 24), -1);
  assert.equal(nearest([], { x: 100, y: 150 }, box, STILL, 24), -1);
});

test('a flag is touched on its cloth or at its foot, and another head close by can still be flagged', () => {
  const hole = { w: 400, h: 300 };
  const box = fitBox(PHOTO, hole);
  const spots = [{ u: 5000, v: 5000 }];
  const foot = { x: 200, y: 150 };
  assert.equal(flagAt(spots, { x: 200, y: 150 - FLAG_LIFT }, box, STILL), 0);
  assert.equal(flagAt(spots, foot, box, STILL), 0);
  assert.equal(flagAt(spots, { x: 200, y: 175 }, box, STILL), -1, 'below the foot is free lawn');
  const zoomed = zoomAt(STILL, foot, 6, box, hole);
  assert.equal(flagAt(spots, { x: 230, y: 160 }, box, zoomed), -1);
});
