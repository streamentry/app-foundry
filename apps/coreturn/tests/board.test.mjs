import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  binCores,
  boardSums,
  closedIn,
  closedYears,
  dropOffRun,
  openBin,
  riskOf,
  supplierSums,
} from '../src/logic/board.ts';
import { must, busyShop, draft, find, TODAY, twoSuppliers } from './support/shop.mjs';
import { EMPTY_SHOP, saveCore } from '../src/logic/shop.ts';

test('money out is every open core, also the ones handed over', () => {
  const b = boardSums(busyShop(), TODAY, 7);
  assert.equal(b.out, 4500 + 3000 + 6050 + 12000);
  assert.deepEqual(b.bins, {
    job: { count: 1, sum: 4500 },
    van: { count: 2, sum: 9050 },
    credit: { count: 1, sum: 12000 },
  });
  assert.equal(b.bins.job.sum + b.bins.van.sum + b.bins.credit.sum, b.out);
});

test('at risk is what still has to go back and ends soon or is over', () => {
  const b = boardSums(busyShop(), TODAY, 7);
  assert.deepEqual([b.risk, b.riskCount, b.overCount], [7500, 2, 1]);
  // 31 December is six days away.
  assert.equal(boardSums(busyShop(), TODAY, 5).risk, 3000);
  assert.equal(boardSums(busyShop(), TODAY, 6).risk, 7500);
});

test('the last day of a window still counts, the day after does not', () => {
  const alt = find(busyShop(), 'alt');
  assert.equal(riskOf(alt, '2026-12-31', 7), 'soon');
  assert.equal(riskOf(alt, '2027-01-01', 7), 'over');
  assert.equal(riskOf(alt, '2026-12-20', 7), 'fine');
  assert.equal(riskOf(find(busyShop(), 'cal'), TODAY, 7), 'open');
  assert.equal(
    riskOf(find(busyShop(), 'rac'), TODAY, 7),
    'open',
    'handed over in time or not, the window is behind it',
  );
});

test('tags hang by deadline, handed-over ones by age', () => {
  let s = busyShop();
  s = must(saveCore(s, draft({ id: 'z1', returnBy: null }), 'van', TODAY));
  s = must(saveCore(s, draft({ id: 'z2', returnBy: '2026-12-28' }), 'van', TODAY));
  assert.deepEqual(
    binCores(s, 'van').map((c) => c.id),
    ['sta', 'z2', 'cal', 'z1'],
  );
  assert.deepEqual(
    binCores(s, 'credit').map((c) => c.id),
    ['rac'],
  );
});

test('the drop-off run is one stop per supplier, tightest window first', () => {
  let s = busyShop();
  s = must(saveCore(s, draft({ id: 'z2', returnBy: '2026-12-28', charge: 100 }), 'van', TODAY));
  const run = dropOffRun(s);
  assert.deepEqual(
    run.map((r) => [r.supplier.id, r.cores.map((c) => c.id), r.sum]),
    [
      ['north', ['sta', 'z2'], 3100],
      ['mill', ['cal'], 6050],
    ],
  );
  assert.deepEqual(dropOffRun(EMPTY_SHOP), []);
});

test('closed cores add up by year and supplier', () => {
  const s = busyShop();
  assert.deepEqual(closedYears(s), ['2026', '2025']);
  assert.deepEqual(closedIn(s, '2026'), {
    cores: [find(s, 'tur')],
    credited: 15000,
    short: 5000,
    lost: 0,
    bySupplier: [{ supplier: s.suppliers[0], count: 1, credited: 15000, short: 5000, lost: 0 }],
  });
  assert.deepEqual([closedIn(s, '2025').lost, closedIn(s, '2025').credited], [1800, 0]);
  assert.equal(closedIn(s, null).cores.length, 2);
});

test('each supplier knows what is open with it', () => {
  const [north, mill] = busyShop().suppliers;
  assert.deepEqual(supplierSums(busyShop(), north.id), { open: 3, sum: 19500, waiting: 12000 });
  assert.deepEqual(supplierSums(busyShop(), mill.id), { open: 1, sum: 6050, waiting: 0 });
});

test('the board opens on the bin that needs the owner', () => {
  assert.equal(openBin(busyShop()), 'van');
  assert.equal(openBin(EMPTY_SHOP), 'job');
  const s = must(saveCore(twoSuppliers(), draft(), 'job', TODAY));
  assert.equal(openBin(s), 'job');
});

test('a large shop is added up quickly', () => {
  const cores = Array.from({ length: 5000 }, (_, i) => ({
    ...find(busyShop(), i % 9 === 0 ? 'sta' : 'tur'),
    id: `c${i}`,
  }));
  const shop = { ...twoSuppliers(), cores };
  const start = performance.now();
  boardSums(shop, TODAY, 7);
  binCores(shop, 'van');
  dropOffRun(shop);
  closedIn(shop, null);
  assert.ok(performance.now() - start < 250);
});
