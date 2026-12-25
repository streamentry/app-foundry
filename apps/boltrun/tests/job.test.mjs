import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, estimate, moveTo, orderedShort, typicalCount } from '../src/core/job.ts';
import { CM, METRE, writeOrder, YARD } from '../src/core/grain.ts';
import { PRESETS, presetPieces } from '../src/core/presets.ts';
import { readJob } from '../src/core/check.ts';
import { checkLaid, inch, randomCloth, seeded } from './bench.mjs';
import { fabric, job, piece, TODAY } from './shop.mjs';

test('the order: layout, spare repeat, waste, then up to an eighth of a yard', () => {
  assert.equal(estimate(job(), 'up').order, YARD * 0.75);
  const patterned = job({ fabric: fabric({ repeatV: inch(27) }), spareRepeat: true });
  const e = estimate(patterned, 'up');
  assert.deepEqual([e.end, e.spare, e.needed], [inch(26), inch(27), inch(53)]);
  assert.equal(e.order, YARD * 1.5);
  assert.equal(estimate(job({ waste: 10 }), 'up').needed, Math.ceil(inch(26) * 1.1));
  assert.equal(
    estimate(job({ ruler: 'metric', pieces: [piece(24, 40)] }), 'up').order,
    1.1 * METRE,
  );
});

test('seam allowance is added on every edge', () => {
  const e = estimate(job({ seam: inch(0.5) }), 'up');
  assert.deepEqual([e.spots[0].w, e.spots[0].h], [inch(25), inch(27)]);
});

test('a job with nothing in it orders nothing, also with a spare repeat', () => {
  const e = estimate(
    job({ pieces: [], fabric: fabric({ repeatV: inch(27) }), spareRepeat: true }),
    'up',
  );
  assert.deepEqual([e.ok, e.order, e.freePercent], [true, 0, 0]);
});

test('welt alone is a job too', () => {
  const e = estimate(
    job({ pieces: [], welt: { length: inch(200), strip: inch(2), bias: true } }),
    'up',
  );
  assert.ok(e.order > 0 && e.welt.joined >= inch(200));
});

test('pieces are numbered in cutting order, from the cut end', () => {
  const e = estimate(job({ pieces: [piece(30, 40), piece(30, 20, { qty: 3 })] }), 'up');
  assert.deepEqual(
    e.spots.map((s) => s.number),
    [1, 2, 3, 4],
  );
  for (let i = 1; i < 4; i += 1) assert.ok(e.spots[i].y >= e.spots[i - 1].y);
});

test('cost is the ordered length times the price of the yard or the meter it was given in', () => {
  const price = { minor: 4850, per: 'yard', currency: 'USD' };
  assert.equal(
    estimate(job({ fabric: fabric({ price }) }), 'up').cost,
    3638,
    '0.75 yd at 48.50, half a cent up',
  );
  const metric = job({
    ruler: 'metric',
    pieces: [piece(24, 40)],
    fabric: fabric({ price: { ...price, per: 'metre' } }),
  });
  assert.equal(estimate(metric, 'up').cost, 5335, '1.1 m at 48.50');
  assert.equal(estimate(job(), 'up').cost, null);
});

test('both runs are compared only when the cloth may be railroaded', () => {
  assert.equal(compare(job()).other, null);
  const sofa = job({ fabric: fabric({ mayRailroad: true }), pieces: [piece(25, 50, { qty: 3 })] });
  const { chosen, other, saves } = compare(sofa);
  assert.deepEqual([chosen.run, other.run], ['up', 'railroad']);
  assert.equal(chosen.order, roundTo(inch(100)));
  assert.equal(other.order, roundTo(inch(75)));
  assert.equal(saves, other.order < chosen.order ? chosen.order - other.order : 0);
  const back = compare({ ...sofa, run: 'railroad' });
  assert.deepEqual([back.chosen.run, back.other.run, back.saves], ['railroad', 'up', 0]);
});
const roundTo = (g) => Math.ceil(g / (YARD / 8)) * (YARD / 8);

test('cloth that may not be railroaded is laid up the roll whatever the job remembers', () => {
  assert.equal(compare(job({ run: 'railroad' })).chosen.run, 'up');
});

test('a job that cannot be laid says which piece and why, and offers the other run', () => {
  const wide = job({
    fabric: fabric({ mayRailroad: true }),
    pieces: [piece(64, 30, { id: 'front' })],
  });
  const { chosen, other } = compare(wide);
  assert.deepEqual([chosen.ok, chosen.stuck], [false, [{ cutId: 'front', why: 'wide' }]]);
  assert.equal(other.ok, true);
});

test('stages: ordering remembers the length, going back forgets it, cutting counts once', () => {
  let j = job({ stageOn: '2026-12-01' });
  let step = moveTo(j, 'quoted', TODAY);
  assert.deepEqual([step.job.stage, step.job.stageOn, step.completed], ['quoted', TODAY, false]);
  step = moveTo(step.job, 'ordered', TODAY);
  assert.equal(step.job.ordered, YARD * 0.75);
  j = { ...step.job, pieces: [piece(24, 50)] };
  assert.equal(orderedShort(j), YARD * 1.5 - YARD * 0.75);
  assert.equal(orderedShort(step.job), 0);
  step = moveTo(step.job, 'cut', TODAY);
  assert.deepEqual(
    [step.completed, step.job.finished, step.job.ordered],
    [true, true, YARD * 0.75],
  );
  step = moveTo(step.job, 'draft', TODAY);
  assert.deepEqual([step.job.ordered, step.job.finished], [null, true]);
  assert.equal(moveTo(step.job, 'cut', TODAY).completed, false, 'the same job is finished once');
});

test('nothing can be quoted that cannot be laid or has nothing in it', () => {
  assert.equal(moveTo(job({ pieces: [] }), 'quoted', TODAY), null);
  assert.equal(moveTo(job({ pieces: [piece(70, 10)] }), 'ordered', TODAY), null);
  assert.equal(moveTo(job({ pieces: [], stage: 'quoted' }), 'draft', TODAY).job.stage, 'draft');
  assert.equal(moveTo(job(), 'draft', TODAY), null, 'already there');
});

test('presets: starting points that say so, fit a 54 inch roll, and pass the check', () => {
  assert.deepEqual(Object.keys(PRESETS), [
    'dining',
    'armchair',
    'wing',
    'sofa2',
    'sofa3',
    'ottoman',
    'headboard',
    'cushion',
  ]);
  for (const key of Object.keys(PRESETS))
    for (const ruler of ['inch', 'metric']) {
      let id = 0;
      const pieces = presetPieces(key, ruler, () => `n${(id += 1)}`);
      const j = job({ ruler, pieces, seam: ruler === 'inch' ? inch(0.5) : CM });
      assert.ok(
        pieces.every((p) => p.typical),
        key,
      );
      assert.equal(typicalCount(j), pieces.length);
      assert.ok(estimate(j, 'up').ok, `${key} ${ruler}`);
      assert.ok(readJob(j), key);
      if (ruler === 'metric')
        for (const p of pieces) assert.equal((p.w % CM) + (p.l % CM), 0, 'whole centimeters');
    }
  const chair = presetPieces('armchair', 'inch', () => 'x').reduce((sum, p) => sum + p.qty, 0);
  assert.ok(chair >= 12, `an armchair has ${chair} pieces`);
});

test('300 random jobs: the order covers the layout, and the free share is a share', () => {
  const r = seeded(12);
  for (let i = 0; i < 300; i += 1) {
    const cloth = randomCloth(r);
    const pieces = Array.from({ length: r.whole(0, 5) }, () =>
      piece(r.whole(6, 30), r.whole(6, 40), { qty: r.whole(1, 3), centre: r.maybe(0.2) }),
    );
    const j = job({
      fabric: fabric(cloth),
      pieces,
      seam: inch(r.pick([0, 0.5])),
      waste: r.whole(0, 25),
      spareRepeat: r.maybe(),
      ruler: r.pick(['inch', 'metric']),
      welt: { length: inch(r.whole(0, 300)), strip: inch(1.5), bias: r.maybe() },
    });
    const e = estimate(j, 'up');
    if (!e.ok) continue;
    checkLaid(j.fabric, e.cuts, 'up', { spots: e.spots, length: e.end });
    assert.ok(e.order >= e.needed && e.needed >= e.end + e.welt.extra + e.spare);
    assert.ok(e.freePercent >= 0 && e.freePercent <= 100, String(e.freePercent));
  }
});

test('the table on the product page is what the app says', () => {
  const orders = (cloth) =>
    [1, 6].map((qty) => {
      const seat = piece(22, 22, { qty, centre: true });
      const j = job({ seam: inch(0.5), spareRepeat: true, fabric: fabric(cloth), pieces: [seat] });
      return writeOrder(estimate(j, 'up').order, 'inch');
    });
  assert.deepEqual(orders({}), ['3/4 yd', '2 yd']);
  assert.deepEqual(orders({ repeatV: inch(27) }), ['1 1/2 yd', '3 yd']);
  assert.deepEqual(orders({ repeatV: inch(27), repeatH: inch(27) }), ['1 1/2 yd', '5 1/4 yd']);
});
