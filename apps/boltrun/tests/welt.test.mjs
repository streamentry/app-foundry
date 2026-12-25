import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lay } from '../src/core/layout.ts';
import { biasStrips, cutWelt, SHORTEST_STRIP, straightStrips } from '../src/core/welt.ts';
import { cut, inch, plain, randomCloth, randomCuts, seeded } from './bench.mjs';

const W = inch(54);
const total = (strips) => strips.reduce((n, s) => n + s, 0);

test('no welt, no strips', () => {
  assert.deepEqual(cutWelt(W, [], inch(10), { length: 0, strip: inch(1.5), bias: false }), {
    patches: [],
    extra: 0,
    joined: 0,
  });
});

test('straight strips come out of the free side of the roll first', () => {
  const { spots, length } = lay(plain(), [cut(40, 60)], 'up');
  const welt = cutWelt(W, spots, length, { length: inch(200), strip: inch(1.5), bias: false });
  assert.equal(welt.extra, 0);
  assert.equal(welt.patches[0].x, inch(40));
  assert.ok(welt.joined >= inch(200));
});

test('with no room beside the pieces, strips are cut across after the last piece', () => {
  const { spots, length } = lay(plain(), [cut(54, 30)], 'up');
  const welt = cutWelt(W, spots, length, { length: inch(100), strip: inch(1.5), bias: false });
  // Each strip is 54 long and loses its own width in the join: 52.5 a strip, so two of them.
  assert.equal(welt.extra, inch(3));
  assert.deepEqual([welt.patches[0].y, welt.patches[0].strips.length], [length, 2]);
});

test('bias strips are counted along the diagonal, corners lost', () => {
  const strips = biasStrips(inch(54), inch(54), inch(1.5));
  const joined = total(strips.map((s) => s - inch(1.5)));
  assert.ok(joined <= (54 * 54 * inch(1)) / 1.5, 'never more than the area holds');
  assert.ok(joined >= ((54 * 54 * inch(1)) / 1.5) * 0.85, 'and not absurdly less');
  assert.ok(strips.every((s) => s >= SHORTEST_STRIP && s <= inch(54) * Math.SQRT2));
});

test('bias costs more cloth than straight', () => {
  const need = (bias) => cutWelt(W, [], 0, { length: inch(540), strip: inch(1.5), bias }).extra;
  assert.ok(need(true) > need(false), `${need(true)} against ${need(false)}`);
});

test('strips too short to be worth a join are not counted', () => {
  assert.deepEqual(straightStrips(inch(10), inch(8), inch(1.5)), { across: false, strips: [] });
  assert.deepEqual(biasStrips(inch(8), inch(8), inch(1.5)), []);
});

test('1,000 random jobs: the welt is there, inside the roll, and on nobody else’s cloth', () => {
  const r = seeded(41);
  let checked = 0;
  for (let i = 0; i < 1000; i += 1) {
    const cloth = randomCloth(r);
    const laid = lay(cloth, randomCuts(r), 'up');
    if (!laid.ok) continue;
    checked += 1;
    const welt = {
      length: inch(r.whole(10, 900)),
      strip: inch(r.whole(4, 16) / 4),
      bias: r.maybe(),
    };
    const got = cutWelt(cloth.width, laid.spots, laid.length, welt);
    assert.ok(got.joined >= welt.length, 'enough');
    const sum = got.patches.flatMap((p) => p.strips).reduce((n, s) => n + s - welt.strip, 0);
    assert.equal(sum, got.joined, 'the strips add up');
    const all = [...laid.spots, ...got.patches];
    for (const p of got.patches) {
      assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= cloth.width);
      assert.ok(p.y + p.h <= laid.length + got.extra, 'on cloth that is ordered');
      const holds = p.strips.reduce((n, s) => n + s, 0) * welt.strip;
      assert.ok(holds <= p.w * p.h, 'no more strips than the patch has area');
      for (const o of all)
        assert.ok(
          o === p || p.x + p.w <= o.x || o.x + o.w <= p.x || p.y + p.h <= o.y || o.y + o.h <= p.y,
          'apart',
        );
    }
  }
  assert.ok(checked > 400);
});
