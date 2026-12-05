import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeJob, makePlane, makePriceItem, makeLine, makeSettings, DEFAULT_SETTINGS, STARTER_ITEMS, nextPosition, sortByPosition, newId } from '../src/domain/model.ts';
import {
  bundleCount, footprintAreaCs, formatFactor, linearTotals, pitchLabel, planeFormula, roofTotals, slopeFactor, slopedAreaCs,
  squaresWithWasteCenti, totalsFormulas,
} from '../src/domain/roof.ts';
import { summarizeJob, summarizeJobs } from '../src/domain/summary.ts';
import { job, planes, lines } from './fixtures.mjs';

test('slope factor is sqrt(rise^2 + 144) / 12', () => {
  assert.equal(slopeFactor(0), 1);
  assert.ok(Math.abs(slopeFactor(12) - 1.414214) < 1e-6);
  assert.ok(Math.abs(slopeFactor(6) - 1.118034) < 1e-6);
  assert.equal(slopeFactor(5), 13 / 12);
});

test('sloped area matches hand calculations to 0.01 sq ft', () => {
  // 30 x 20 ft at 6 in 12: 600 sq ft x 1.118034 = 670.82
  assert.equal(slopedAreaCs({ lengthT: 3600, widthT: 2400, rise: 6 }), 67082);
  // 24 x 10 ft at 5 in 12: 240 x 13/12 = 260 exactly
  assert.equal(slopedAreaCs({ lengthT: 2880, widthT: 1200, rise: 5 }), 26000);
  // 20 x 10 ft flat: 200 exactly
  assert.equal(slopedAreaCs({ lengthT: 2400, widthT: 1200, rise: 0 }), 20000);
  // 20 x 10 ft at 12 in 12: 200 x 1.414214 = 282.84
  assert.equal(slopedAreaCs({ lengthT: 2400, widthT: 1200, rise: 12 }), 28284);
  // 9 in 12 and 16 in 12 are exact integer hypotenuses (15 and 20)
  assert.equal(slopedAreaCs({ lengthT: 2400, widthT: 1200, rise: 9 }), 25000);
  assert.equal(slopedAreaCs({ lengthT: 2400, widthT: 1200, rise: 16 }), 33333);
  assert.equal(footprintAreaCs(3600, 2400), 60000);
});

test('totals: squares, waste and bundles with explicit rounding', () => {
  const t = roofTotals(job, planes);
  assert.equal(t.planeCount, 2);
  assert.equal(t.areaCs, 134164);
  assert.equal(t.squaresCenti, 1342); // 13.4164
  assert.equal(t.squaresWasteCenti, 1476); // 14.758
  assert.equal(t.bundles, 45); // 14.76 x 3 = 44.28
});

test('waste and bundle rounding edges', () => {
  assert.equal(squaresWithWasteCenti(50, 0), 1); // 0.005 squares rounds half up to 0.01
  assert.equal(squaresWithWasteCenti(49, 0), 0);
  assert.equal(squaresWithWasteCenti(100_000, 1000), 1100);
  assert.equal(bundleCount(1000, 30), 30);
  assert.equal(bundleCount(1001, 30), 31);
  assert.equal(bundleCount(0, 30), 0);
  assert.equal(bundleCount(1000, 33), 33);
});

test('an empty job has zero totals, not NaN', () => {
  const t = roofTotals(job, []);
  assert.deepEqual([t.planeCount, t.areaCs, t.squaresCenti, t.squaresWasteCenti, t.bundles], [0, 0, 0, 0, 0]);
});

test('linear totals add eaves + rakes and ridges + hips', () => {
  const l = linearTotals(job);
  assert.equal(l.starterT, 9600);
  assert.equal(l.eavesRakesT, 9600);
  assert.equal(l.ridgeCapT, 3600);
  assert.equal(l.valleysT, 600);
});

test('slope factor text follows the locale decimal separator', () => {
  assert.equal(formatFactor(6, 'en-US'), '1.1180');
  assert.equal(formatFactor(6, 'de-DE'), '1,1180');
  assert.equal(formatFactor(0, 'de-DE'), '1,0000');
  assert.match(planeFormula(planes[0], 'imperial', 'de-DE'), /× 1,1180 = /);
});

test('audit text shows the formula with substituted values', () => {
  assert.equal(planeFormula(planes[0], 'imperial', 'en-US'), '30 ft × 20 ft = 600.00 sq ft × 1.1180 = 670.82 sq ft');
  const lines3 = totalsFormulas(job, roofTotals(job, planes), 'en-US');
  assert.equal(lines3[0], 'Squares = 1,341.64 sq ft ÷ 100 = 13.42');
  assert.equal(lines3[1], 'With waste = 1,341.64 × (1 + 10 %) ÷ 100 = 14.76 squares');
  assert.equal(lines3[2], 'Bundles = 14.76 × 3 per square, rounded up = 45');
  assert.equal(pitchLabel(0), 'Flat');
  assert.equal(pitchLabel(6), '6 in 12');
});

test('validators reject out-of-range or malformed values', () => {
  const base = { ...job };
  assert.throws(() => makeJob({ ...base, client: ' ' }), /required/);
  assert.throws(() => makeJob({ ...base, wasteBp: 5001 }), /Waste/);
  assert.throws(() => makeJob({ ...base, wasteBp: 10.5 }), RangeError);
  assert.throws(() => makeJob({ ...base, bundlesTenths: 5 }), /Bundles/);
  assert.throws(() => makeJob({ ...base, taxBp: 10001 }), /Tax/);
  assert.throws(() => makeJob({ ...base, validDays: 0 }), /Validity/);
  assert.throws(() => makeJob({ ...base, date: '2026-13-01' }), RangeError);
  assert.throws(() => makeJob({ ...base, units: 'furlongs' }), /unit system/);
  assert.throws(() => makeJob({ ...base, eavesT: -1 }), /Eaves/);
  assert.throws(() => makePlane({ ...planes[0], rise: 25 }), /Pitch/);
  assert.throws(() => makePlane({ ...planes[0], rise: 2.5 }), /Pitch/);
  assert.throws(() => makePlane({ ...planes[0], lengthT: 0 }), /Length/);
  assert.throws(() => makePlane({ ...planes[0], widthT: 120_001 }), /Width/);
  assert.throws(() => makePlane({ ...planes[0], name: '' }), /required/);
  assert.equal(makePlane({ ...planes[0], rise: 24 }).rise, 24);
  assert.throws(() => makePriceItem({ id: 'x', name: 'A', unit: 'each', measure: 'squares', priceCents: 1, position: 0 }), /does not match/);
  assert.throws(() => makePriceItem({ id: 'x', name: 'A', unit: 'each', measure: 'none', priceCents: -1, position: 0 }), /Price/);
  assert.throws(() => makeLine({ ...lines[0], qtyCenti: -1 }), /Quantity/);
  assert.throws(() => makeLine({ ...lines[0], unit: 'bundle' }), /does not match/);
  assert.throws(() => makeSettings({ ...DEFAULT_SETTINGS, currency: '' }), /required/);
  assert.throws(() => makeSettings({ ...DEFAULT_SETTINGS, wasteBp: 6000 }), /Waste/);
});

test('starter list has names but no prices; ids and positions are generated', () => {
  assert.equal(STARTER_ITEMS.length, 8);
  assert.ok(STARTER_ITEMS.every((i) => !('priceCents' in i)));
  assert.ok(STARTER_ITEMS.some((i) => i.name === 'Ice and water barrier'));
  const a = newId('job', 1000, () => 0.5);
  assert.match(a, /^job_[0-9a-z]+$/);
  assert.notEqual(newId('job', 1000, () => 0.1), a);
  assert.equal(nextPosition([]), 0);
  assert.equal(nextPosition([{ position: 0 }, { position: 4 }]), 5);
  assert.deepEqual(sortByPosition([{ id: 'b', position: 1 }, { id: 'a', position: 1 }, { id: 'c', position: 0 }]).map((x) => x.id), ['c', 'a', 'b']);
});

test('summaries group planes and lines per job, newest job first', () => {
  const other = makeJob({ ...job, id: 'j2', client: 'Other', date: '2026-12-06' });
  const otherPlane = makePlane({ ...planes[0], id: 'p9', jobId: 'j2' });
  const all = summarizeJobs([job, other], [...planes, otherPlane], lines);
  assert.deepEqual(all.map((s) => s.job.id), ['j2', 'j1']);
  assert.equal(all[0].planes.length, 1);
  assert.equal(all[0].roof.areaCs, 67082);
  assert.equal(all[1].planes.length, 2);
  assert.equal(all[1].lines.length, 6);
  assert.equal(summarizeJob(job, [], []).estimate.totalCents, 0);
});
