import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  explainRoom, explainTotals, makeRoom, mulDivRoundHalfUp, paintPricing, quotePaintableH, quoteTotals, roomFigures, roomPricing, roomShares,
  taxMinor,
} from '../src/domain/index.ts';
import { draft, off, room } from './helpers.mjs';

test('room geometry: walls, openings, ceiling in hundredths', () => {
  const f = roomFigures(room());
  assert.equal(f.perimeterH, 4400);
  assert.equal(f.grossWallsH, 35_200); // 2 x (12 + 10) x 8 = 352 ft2
  assert.equal(f.openingsH, 5100); // 21 + 2 x 15 = 51 ft2
  assert.equal(f.netWallsH, 30_100); // 301 ft2
  assert.equal(f.ceilingH, 12_000); // 120 ft2
  assert.equal(f.trimLengthH, 4400); // perimeter
  assert.equal(f.paintableH, 42_100);
  assert.equal(f.coatAreaH, 30_100 * 2 + 12_000 * 1);
});

test('areas round half-up exactly once', () => {
  const tiny = roomFigures(room({ lengthH: 5, widthH: 10, openings: [] })); // 0.05 x 0.10 = 0.0005 -> hundredths 0.5 -> 1
  assert.equal(tiny.ceilingH, 1);
  const odd = roomFigures(room({ lengthH: 1055, widthH: 945, heightH: 825, openings: [] }));
  assert.equal(odd.ceilingH, 9970); // 9969.75
  assert.equal(odd.grossWallsH, 33_000); // 4000 x 825 / 100
  const below = roomFigures(room({ lengthH: 4, widthH: 10, openings: [] })); // 0.4 -> 0
  assert.equal(below.ceilingH, 0);
});

test('openings larger than the wall floor the wall area at zero', () => {
  const f = roomFigures(room({ openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 99_999 }] }));
  assert.equal(f.netWallsH, 0);
  assert.equal(f.openingsH, 99_999);
});

test('a typed trim length replaces the perimeter; switched-off surfaces leave the paintable area', () => {
  assert.equal(roomFigures(room({ trimLengthH: 6000 })).trimLengthH, 6000);
  const noWalls = roomFigures(room({ surfaces: { ...room().surfaces, walls: off } }));
  assert.equal(noWalls.paintableH, 12_000);
  assert.equal(noWalls.coatAreaH, 12_000);
});

test('room pricing matches the hand total to the cent', () => {
  const q = draft();
  const p = roomPricing(q.rooms[0], q);
  assert.equal(p.walls, 33_110); // 301 ft2 x 2 coats x $0.55
  assert.equal(p.ceiling, 7200); // 120 x 1 x $0.60
  assert.equal(p.trim, 11_000); // 44 ft x 2 x $1.25
  assert.equal(p.doors, 9000); // 2 x 1 x $45
  assert.equal(p.windows, 6000); // 2 x 1 x $30
  assert.equal(p.labor, 0);
  assert.equal(p.total, 66_310);
});

test('each line rounds once, not the running sum', () => {
  const q = draft({ rates: { wallsMinor: 33, ceilingMinor: 33, trimMinor: 0, doorMinor: 0, windowMinor: 0 } });
  const p = roomPricing(q.rooms[0], q);
  assert.equal(p.walls, 19_866); // 60200 x 33 / 100 = 19866 exactly
  assert.equal(p.ceiling, 3960); // 12000 x 33 / 100
  const odd = draft({ rooms: [room({ openings: [], lengthH: 1055, widthH: 945, heightH: 825 })], rates: { wallsMinor: 7, ceilingMinor: 7, trimMinor: 0, doorMinor: 0, windowMinor: 0 } });
  const o = roomPricing(odd.rooms[0], odd);
  assert.equal(o.ceiling, 698); // 9970 x 7 / 100 = 697.9 -> 698
  assert.equal(mulDivRoundHalfUp(1, 1, 2), 1); // exactly half rounds up
});

test('labor-hours mode prices by minutes times the hourly rate', () => {
  const q = draft({ laborMode: true, hourlyRateMinor: 5500 });
  assert.equal(roomPricing(q.rooms[0], q).total, 8250); // 90 min
  const odd = draft({ laborMode: true, rooms: [room({ laborMinutes: 85 })] });
  assert.equal(roomPricing(odd.rooms[0], odd).labor, 7792); // 7791.67
  assert.equal(roomShares(q.rooms[0], q), null);
});

test('room shares: walls, ceiling and other add to 100 percent', () => {
  const q = draft();
  const s = roomShares(q.rooms[0], q);
  assert.equal(s.wallsBps, 4993); // 33110 / 66310
  assert.equal(s.ceilingBps, 1086); // 7200 / 66310
  assert.equal(s.wallsBps + s.ceilingBps + s.otherBps, 10_000);
  const zero = draft({ rates: { wallsMinor: 0, ceilingMinor: 0, trimMinor: 0, doorMinor: 0, windowMinor: 0 } });
  assert.equal(roomShares(zero.rooms[0], zero), null);
});

test('paint: containers round up, markup is its own basis-point line', () => {
  const p = paintPricing(draft());
  assert.equal(p.coatAreaH, 72_200);
  assert.equal(p.containers, 3); // 722 / 350 = 2.06
  assert.equal(p.costMinor, 11_550);
  assert.equal(p.markupMinor, 1155);
  assert.equal(p.totalMinor, 12_705);
  const exact = paintPricing(draft({ paint: { coverageHundredths: 72_200, containerPriceMinor: 1000, markupBps: 0 } }));
  assert.equal(exact.containers, 1);
  const none = paintPricing(draft({ paint: { coverageHundredths: 0, containerPriceMinor: 0, markupBps: 0 } }));
  assert.equal(none.containers, 0);
  assert.equal(none.totalMinor, 0);
});

test('quote totals: subtotal, discount, tax, total', () => {
  const t = quoteTotals(draft());
  assert.equal(t.roomsMinor, 66_310);
  assert.equal(t.materialsMinor, 12_705);
  assert.equal(t.subtotalMinor, 79_015);
  assert.equal(t.discountMinor, 10_000);
  assert.equal(t.taxableMinor, 69_015);
  assert.equal(t.taxMinor, 5694); // 5693.7375
  assert.equal(t.totalMinor, 74_709);
  assert.equal(taxMinor(10, 500), 1); // 0.5 rounds up
});

test('a discount larger than the subtotal is capped, never negative', () => {
  const t = quoteTotals(draft({ discountMinor: 9_999_999 }));
  assert.equal(t.discountMinor, 79_015);
  assert.equal(t.totalMinor, 0);
});

test('paintable area totals across rooms; an empty quote totals zero', () => {
  assert.equal(quotePaintableH(draft({ rooms: [room(), room({ id: 'r2', openings: [] })] })), 42_100 + 47_200);
  assert.equal(quoteTotals(draft({ rooms: [] })).totalMinor, 0);
});

test('every figure has a visible formula with the typed numbers', () => {
  const q = draft();
  const lines = explainRoom(q.rooms[0], q);
  assert.equal(lines[0].formula, '2 x (12 + 10) x 8, rounded half-up once');
  assert.equal(lines[0].value, '352 ft²');
  assert.ok(lines.some((l) => l.label === 'Walls price' && l.value === '$331.10'));
  assert.ok(explainTotals(q).some((l) => l.label === 'Tax' && l.value === '$56.94'));
  assert.ok(explainTotals(q).some((l) => l.label === 'Total' && l.value === '$747.09'));
  assert.ok(explainRoom(draft({ laborMode: true }).rooms[0], draft({ laborMode: true })).some((l) => l.label === 'Labor price'));
});

test('room validation rejects bad geometry and settings', () => {
  assert.throws(() => makeRoom({ ...room(), lengthH: 0 }), /Length/);
  assert.throws(() => makeRoom({ ...room(), heightH: 1_000_000 }), /Height/);
  assert.throws(() => makeRoom({ ...room(), surfaces: { ...room().surfaces, walls: { on: true, coats: 5 } } }), /Coats/);
  assert.throws(() => makeRoom({ ...room(), name: '  ' }), /required/);
  assert.throws(() => makeRoom({ ...room(), openings: [{ id: 'o', label: '', count: 0, areaHundredths: 1 }] }), /count/);
  assert.throws(() => makeRoom({ ...room(), openings: [room().openings[0], room().openings[0]] }), /Duplicate/);
});
