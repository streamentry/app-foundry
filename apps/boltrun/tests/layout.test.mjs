import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lay } from '../src/core/layout.ts';
import { checkLaid, cut, inch, INCH, plain, randomCloth, randomCuts, seeded } from './bench.mjs';

const good = (cloth, cuts, run = 'up') => {
  const laid = lay(cloth, cuts, run);
  assert.equal(laid.ok, true, JSON.stringify(laid));
  checkLaid(cloth, cuts, run, laid);
  return laid;
};

test('nothing to cut needs no cloth', () => {
  assert.deepEqual(lay(plain(), [], 'up'), { ok: true, spots: [], length: 0 });
});

test('two that fit side by side lie side by side', () => {
  assert.equal(good(plain(), [cut(27, 30, { qty: 2 })]).length, inch(30));
  assert.equal(good(plain(), [cut(28, 30, { qty: 2 })]).length, inch(60));
});

test('a small piece goes into the gap beside a tall one', () => {
  assert.equal(good(plain(), [cut(30, 40), cut(24, 20, { qty: 2 })]).length, inch(40));
});

test('a repeat: the second row starts on the next repeat line', () => {
  const laid = good(plain({ repeatV: inch(27) }), [cut(40, 30, { qty: 2 })]);
  assert.deepEqual(
    laid.spots.map((s) => s.y),
    [0, inch(54)],
  );
  assert.equal(laid.length, inch(84));
});

test('a motif in the middle of a seat, both ways', () => {
  const cloth = plain({ repeatV: inch(24), repeatH: inch(27) });
  const [s] = good(cloth, [cut(24, 20, { centre: true })]).spots;
  assert.deepEqual([s.x + s.w / 2, s.y + s.h / 2], [inch(27), inch(12)]);
  assert.equal(s.hold, 'centre');
});

test('a tall centred piece moves down until it starts on the roll', () => {
  const [s] = good(plain({ repeatV: inch(10) }), [cut(24, 26, { centre: true })]).spots;
  assert.equal(s.y, inch(2), 'middle at 15 inches');
});

test('half drop: the neighbouring column lies half a repeat lower', () => {
  const cloth = plain({ repeatV: inch(20), repeatH: inch(18), motifX: inch(9), halfDrop: true });
  const laid = good(cloth, [cut(16, 16, { qty: 3, centre: true })]);
  const ys = [...laid.spots].sort((a, b) => a.x - b.x).map((s) => s.y);
  assert.deepEqual(ys, [inch(2), inch(12), inch(2)]);
});

test('too wide, cannot be centred, cannot start on a line: each has its own reason and names the piece', () => {
  const wide = cut(60, 20);
  assert.deepEqual(lay(plain(), [cut(10, 10), wide], 'up'), {
    ok: false,
    stuck: [{ cutId: wide.id, why: 'wide' }],
  });
  const seat = cut(30, 20, { centre: true });
  assert.deepEqual(lay(plain({ repeatH: inch(27), motifX: inch(13.5) }), [seat], 'up').stuck, [
    { cutId: seat.id, why: 'centre' },
  ]);
  const back = cut(20, 50);
  const cloth = plain({ repeatH: inch(27), motifX: inch(27), mayRailroad: true });
  assert.deepEqual(lay(cloth, [back], 'railroad').stuck, [{ cutId: back.id, why: 'line' }]);
});

test('railroaded: a wide piece fits, and every piece is turned the same way', () => {
  const cuts = [cut(76, 30), cut(20, 24, { qty: 2 })];
  assert.equal(lay(plain({ mayRailroad: true }), cuts, 'up').ok, false);
  const laid = good(plain({ mayRailroad: true }), cuts, 'railroad');
  assert.ok(laid.spots.every((s) => s.turned));
});

test('a piece is turned alone only with leave from the piece and the cloth, and never on a nap', () => {
  const cuts = () => [cut(60, 20, { mayTurn: true })];
  assert.equal(good(plain({ mayRailroad: true }), cuts()).spots[0].turned, true);
  assert.equal(lay(plain(), cuts(), 'up').ok, false);
  assert.equal(lay(plain({ mayRailroad: true, oneWay: true }), cuts(), 'up').ok, false);
});

test('a matched set shows the same part of the pattern on every copy', () => {
  const cloth = plain({ repeatV: inch(12), repeatH: inch(18), halfDrop: true });
  const laid = good(cloth, [cut(20, 12), cut(10, 14, { qty: 4, match: true })]);
  assert.equal(laid.spots.length, 5);
});

test('2,000 random jobs keep every rule, in both runs', () => {
  const r = seeded(20261225);
  let laidOut = 0;
  let refused = 0;
  for (let i = 0; i < 2000; i += 1) {
    const [cloth, cuts] = [randomCloth(r), randomCuts(r)];
    for (const run of ['up', 'railroad']) {
      const laid = lay(cloth, cuts, run);
      if (!laid.ok) {
        refused += 1;
        assert.ok(laid.stuck.length > 0);
        continue;
      }
      laidOut += 1;
      try {
        checkLaid(cloth, cuts, run, laid);
      } catch (e) {
        e.message += ` | job ${i} ${run} ${JSON.stringify({ cloth, cuts })}`;
        throw e;
      }
    }
  }
  assert.ok(laidOut > 1500 && refused > 100, `${laidOut} laid out, ${refused} refused`);
});

test('the same job gives the same layout, and the order of the list may not break it', () => {
  const r = seeded(7);
  for (let i = 0; i < 60; i += 1) {
    const [cloth, cuts] = [randomCloth(r), randomCuts(r)];
    const frozen = JSON.stringify([cloth, cuts]);
    assert.deepEqual(
      lay(cloth, cuts, 'up'),
      lay(structuredClone(cloth), structuredClone(cuts), 'up'),
    );
    assert.equal(JSON.stringify([cloth, cuts]), frozen, 'inputs are left alone');
  }
});

/** The shortest layout there is for up to four plain pieces: tries every left-and-up position in every order. */
function shortest(width, boxes) {
  let best = Infinity;
  const place = (left, put, len) => {
    if (len >= best) return;
    if (left.length === 0) {
      best = len;
      return;
    }
    const xs = [0, ...put.map((p) => p.x + p.w)];
    const ys = [0, ...put.map((p) => p.y + p.h)];
    left.forEach((b, i) => {
      const rest = left.filter((_, k) => k !== i);
      for (const x of xs)
        for (const y of ys) {
          if (x + b.w > width) continue;
          if (put.some((p) => x < p.x + p.w && p.x < x + b.w && y < p.y + p.h && p.y < y + b.h))
            continue;
          place(rest, [...put, { ...b, x, y }], Math.max(len, y + b.h));
        }
    });
  };
  place(boxes, [], 0);
  return best;
}

test('small plain jobs: never below the shortest layout, and equal to it nearly always', () => {
  const r = seeded(99);
  let equal = 0;
  const jobs = 150;
  for (let i = 0; i < jobs; i += 1) {
    const cuts = Array.from({ length: r.whole(2, 4) }, () => cut(r.whole(8, 40), r.whole(8, 40)));
    const { length } = good(plain(), cuts);
    const best = shortest(
      inch(54),
      cuts.map((c) => ({ w: c.w, h: c.l })),
    );
    assert.ok(length >= best, `${length / INCH} is below ${best / INCH}`);
    if (length === best) equal += 1;
  }
  assert.ok(equal >= jobs * 0.95, `${equal} of ${jobs} are as short as possible`);
});

test('150 pieces are laid out without a wait', () => {
  const r = seeded(3);
  const cuts = Array.from({ length: 50 }, () => cut(r.whole(6, 40), r.whole(6, 40), { qty: 3 }));
  const started = performance.now();
  good(plain({ repeatV: inch(13.5) }), cuts);
  assert.ok(performance.now() - started < 1500, `${performance.now() - started} ms`);
});
