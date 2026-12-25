import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clamp, linesOf, motifsOf, MOST_ZOOM, settleAt, zoomAbout } from '../src/core/rollview.ts';
import { inch, plain, seeded } from './bench.mjs';

test('a drawing smaller than the window stays put; a larger one cannot be pushed out of it', () => {
  assert.equal(clamp(40, 100, 300), 0);
  assert.equal(clamp(-500, 900, 300), -500);
  assert.equal(clamp(-700, 900, 300), -600);
  assert.equal(clamp(20, 900, 300), 0);
});

test('zooming keeps the point under the fingers where it is', () => {
  const r = seeded(4);
  for (let i = 0; i < 200; i += 1) {
    const [at, focus] = [-r.whole(0, 900), r.whole(0, 300)];
    const [from, to] = [1 + r.next() * 3, 1 + r.next() * 3];
    const moved = zoomAbout(at, focus, from, to);
    assert.ok(Math.abs((focus - at) / from - (focus - moved) / to) < 1e-6);
  }
  assert.equal(settleAt(9), MOST_ZOOM);
  assert.equal(settleAt(0.2), 1);
});

test('repeat lines and motifs lie where the layout puts them, and too many are not drawn', () => {
  const cloth = plain({ repeatV: inch(20), repeatH: inch(18), motifX: inch(9), halfDrop: true });
  assert.deepEqual(
    linesOf({ ...cloth, halfDrop: false }, inch(50)).map((l) => [l.x, l.w, l.y]),
    [
      [0, inch(54), 0],
      [0, inch(54), inch(20)],
      [0, inch(54), inch(40)],
    ],
  );
  assert.deepEqual(
    linesOf(cloth, inch(25)).map((l) => [l.x, l.w, l.y]),
    [
      [0, inch(18), 0],
      [0, inch(18), inch(20)],
      [inch(18), inch(18), inch(10)],
      [inch(36), inch(18), 0],
      [inch(36), inch(18), inch(20)],
    ],
  );
  const motifs = motifsOf(cloth, inch(40));
  assert.deepEqual(
    motifs.filter((m) => m.y <= inch(20)),
    [
      { x: inch(9), y: inch(10) },
      { x: inch(27), y: inch(0) },
      { x: inch(27), y: inch(20) },
      { x: inch(45), y: inch(10) },
    ],
  );
  assert.deepEqual(linesOf(plain(), inch(50)), []);
  assert.deepEqual(
    motifsOf(plain({ repeatV: inch(9) }), inch(50)),
    [],
    'no column, no spot to mark',
  );
  assert.equal(linesOf(plain({ repeatV: inch(0.5) }), inch(4000)), null);
  assert.equal(motifsOf(plain({ repeatV: inch(1), repeatH: inch(1) }), inch(400)), null);
});
