/** Shared by the tests: a seeded generator, shorthand for lengths, and a checker that knows the rules of the cloth. */
import assert from 'node:assert/strict';

export const INCH = 4064;
export const inch = (n) => {
  const g = n * INCH;
  assert.equal(g % 2, 0, `${n} in is not on the grid`);
  return g;
};

export function seeded(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const whole = (from, to) => from + Math.floor(next() * (to - from + 1));
  return {
    next,
    whole,
    maybe: (p = 0.5) => next() < p,
    pick: (list) => list[whole(0, list.length - 1)],
  };
}

export const plain = (over = {}) => ({
  width: inch(54),
  repeatV: 0,
  repeatH: 0,
  motifX: null,
  halfDrop: false,
  oneWay: false,
  mayRailroad: false,
  ...over,
});
let made = 0;
export const cut = (w, l, over = {}) => ({
  id: `c${(made += 1)}`,
  w: inch(w),
  l: inch(l),
  qty: 1,
  centre: false,
  match: false,
  mayTurn: false,
  ...over,
});

export function randomCloth(r) {
  const repeatV = r.maybe(0.7) ? inch(r.whole(4, 54) / 2) : 0;
  const repeatH = r.maybe(0.6) ? inch(r.whole(8, 54) / 2) : 0;
  return plain({
    width: inch(r.pick([48, 54, 54, 55, 60])),
    repeatV,
    repeatH,
    motifX: r.maybe(0.6) ? null : inch(r.whole(0, 40) / 2),
    halfDrop: repeatV > 0 && repeatH > 0 && r.maybe(0.4),
    oneWay: r.maybe(0.4),
    mayRailroad: r.maybe(0.5),
  });
}
export const randomCuts = (r, most = 7) =>
  Array.from({ length: r.whole(1, most) }, () =>
    cut(r.maybe(0.06) ? r.whole(40, 64) : r.whole(6, 60) / 2, r.whole(6, 70) / 2, {
      qty: r.whole(1, 3),
      centre: r.maybe(0.3),
      match: r.maybe(0.3),
      mayTurn: r.maybe(0.4),
    }),
  );

const mod = (a, m) => ((a % m) + m) % m;

/** Every rule a layout has to keep, checked from the drawing alone. Throws on the first one that is broken. */
export function checkLaid(cloth, cuts, run, laid) {
  const { width, repeatV: V, repeatH: H } = cloth;
  const drop = cloth.halfDrop && V > 0 && H > 0;
  const motif = cloth.motifX ?? width / 2;
  const { spots, length } = laid;
  for (const c of cuts)
    assert.deepEqual(
      spots
        .filter((s) => s.cutId === c.id)
        .map((s) => s.copy)
        .sort((a, b) => a - b),
      Array.from({ length: c.qty }, (_, i) => i + 1),
      'every copy once',
    );
  assert.equal(
    spots.length,
    cuts.reduce((n, c) => n + c.qty, 0),
  );
  spots.forEach((a, i) => {
    assert.ok([a.x, a.y, a.w, a.h].every(Number.isSafeInteger), 'whole grains');
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= width && a.y + a.h <= length, 'inside the roll');
    for (const b of spots.slice(i + 1))
      assert.ok(
        a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
        'no overlap',
      );
  });
  /** Which pattern column a point across the roll lies in. */
  const column = (x) => Math.floor((x - (motif - H / 2)) / H);
  const fall = (col) => (drop && mod(col, 2) === 1 ? V / 2 : 0);
  for (const s of spots) {
    const c = cuts.find((k) => k.id === s.cutId);
    assert.deepEqual([s.w, s.h], s.turned ? [c.l, c.w] : [c.w, c.l], 'cut to size');
    if (s.turned !== (run === 'railroad'))
      assert.ok(c.mayTurn && cloth.mayRailroad && !cloth.oneWay, 'turned without leave');
    const [mx, my] = [s.x + s.w / 2, s.y + s.h / 2];
    if (c.centre) {
      if (H > 0) assert.equal(mod(mx - motif, H), 0, 'motif in the middle across');
      const col = H > 0 ? Math.round((mx - motif) / H) : 0;
      if (V > 0) assert.equal(mod(my - V / 2 - fall(col), V), 0, 'motif in the middle along');
    } else if (!s.turned && V > 0)
      assert.equal(mod(s.y - (H > 0 ? fall(column(mx)) : 0), V), 0, 'top edge on a repeat line');
    else if (s.turned && H > 0)
      assert.equal(mod(s.x - (motif - H / 2), H), 0, 'top edge on a repeat line across');
  }
  for (const c of cuts.filter((k) => k.match)) {
    const [first, ...rest] = spots.filter((s) => s.cutId === c.id);
    for (const s of rest) {
      assert.equal(s.turned, first.turned, 'a set runs one way');
      const cols = H > 0 ? (s.x - first.x) / H : 0;
      if (H > 0) assert.ok(Number.isInteger(cols), 'a set shows the same part across');
      if (V > 0)
        assert.equal(mod(s.y - first.y - (drop ? cols * (V / 2) : 0), V), 0, 'and the same along');
    }
  }
  assert.equal(
    length,
    Math.max(0, ...spots.map((s) => s.y + s.h)),
    'length ends at the last piece',
  );
  const area = spots.reduce((sum, s) => sum + s.w * s.h, 0);
  assert.ok(length * width >= area, 'never below the area');
}
