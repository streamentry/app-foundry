import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionsCSV, batchesCSV, cell } from '../src/domain/csv.ts';
import { monthLosses, monthsWithEntries, orderLess } from '../src/domain/losses.ts';
import { plainMoney, priceText, readPrice, showMoney } from '../src/domain/money.ts';
import { saveProduct } from '../src/domain/shop.ts';
import { act, batch, product, shopOf } from './kit.mjs';

/** December: milk pulled twice, yoghurt marked down twice then pulled, rice sold out. */
function december() {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-05', 10);
  s = act(s, 'm1', 'pull', '2026-12-06', 4);
  s = batch(s, 'm2', 'milk', '2026-12-12', 10);
  s = act(s, 'm2', 'pull', '2026-12-13', 3);
  s = batch(s, 'y1', 'yoghurt', '2026-12-20', 20);
  s = act(s, 'y1', 'markdown', '2026-12-14', 10, 30, 'first');
  s = act(s, 'y1', 'markdown', '2026-12-19', 6, 50, 'final');
  s = act(s, 'y1', 'pull', '2026-12-21', 2);
  s = batch(s, 'r1', 'rice', '2026-12-30', 8);
  s = act(s, 'r1', 'sold', '2026-12-22', 0);
  s = batch(s, 'r2', 'rice', '2026-12-10', 5);
  s = act(s, 'r2', 'pull', '2026-12-11', 5);
  return s;
}

test('a month adds up what was pulled, by units and by shelf value', () => {
  const m = monthLosses(december(), '2026-12');
  assert.equal(m.pulledUnits, 4 + 3 + 2 + 5);
  assert.equal(m.pulledValue, 7 * 120 + 2 * 90);
  assert.equal(m.unpricedUnits, 5);
  assert.deepEqual([m.closed, m.soldOut, m.stockedUnits], [5, 1, 53]);
  assert.deepEqual(
    m.byProduct.map((r) => [r.product.id, r.pulledUnits, r.pulledValue, r.pulledBatches]),
    [
      ['milk', 7, 840, 2],
      ['yoghurt', 2, 180, 1],
      ['rice', 5, 0, 1],
    ],
  );
});

test('a deeper markdown counts only its extra cut', () => {
  const m = monthLosses(december(), '2026-12');
  assert.equal(m.markdowns, 2);
  // 10 units at 30% of 0.90, then 6 units at a further 20%.
  assert.equal(m.markdownValue, 270 + 108);
});

test('entries count in the month they were made, whatever the pack said', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-31', 10);
  s = act(s, 'y1', 'markdown', '2026-12-28', 10, 30, 'first');
  s = act(s, 'y1', 'markdown', '2027-01-01', 5, 50, 'final');
  s = act(s, 'y1', 'pull', '2027-01-02', 1);
  assert.deepEqual(
    [monthLosses(s, '2026-12').pulledUnits, monthLosses(s, '2026-12').markdownValue],
    [0, 270],
  );
  const jan = monthLosses(s, '2027-01');
  assert.deepEqual([jan.pulledUnits, jan.markdownValue, jan.markdowns], [1, 90, 1]);
  assert.deepEqual(monthsWithEntries(s, '2027-02'), ['2027-02', '2027-01', '2026-12']);
  assert.equal(monthLosses(s, '2026-11').closed, 0);
});

test('a product pulled twice in sixty days for a quarter of its stock is one to order less of', () => {
  const s = december();
  const less = orderLess(s, '2026-12-24');
  // Milk: 7 of 20. Yoghurt has one pulled batch; rice 5 of 13 but one pulled batch.
  assert.deepEqual(
    less.map((r) => [r.product.id, r.share, r.pulledBatches]),
    [['milk', 35, 2]],
  );
  // Sixty days on, the same batches no longer count.
  assert.deepEqual(orderLess(s, '2027-02-20'), []);
  const retired = saveProduct(s, product('milk', 'Dairy', 3, 120, { retired: true }));
  assert.deepEqual(orderLess(retired, '2026-12-24'), []);
});

test('a small share pulled is not a pattern', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-05', 50);
  s = act(s, 'm1', 'pull', '2026-12-06', 2);
  s = batch(s, 'm2', 'milk', '2026-12-12', 50);
  s = act(s, 'm2', 'pull', '2026-12-13', 2);
  assert.deepEqual(orderLess(s, '2026-12-24'), []);
});

test('prices are read with a point or a comma and kept as whole minor units', () => {
  assert.equal(readPrice('1.2', 2), 120);
  assert.equal(readPrice('1,25', 2), 125);
  assert.equal(readPrice('12', 2), 1200);
  assert.equal(readPrice(' ', 2), null);
  assert.equal(readPrice('1.234', 2), undefined);
  assert.equal(readPrice('-1', 2), undefined);
  assert.equal(readPrice('1e3', 2), undefined);
  assert.equal(readPrice('25000', 0), 25000);
  assert.equal(readPrice('25000.5', 0), undefined);
  assert.equal(readPrice('99999999', 0), 99999999);
  assert.equal(readPrice('9999999.99', 2), undefined);
});

test('money is shown grouped, with the shop symbol', () => {
  assert.equal(plainMoney(120450, 2), '1,204.50');
  assert.equal(plainMoney(5, 2), '0.05');
  assert.equal(plainMoney(1250000, 0), '1,250,000');
  assert.equal(showMoney(840, { symbol: '$', decimals: 2 }), '$8.40');
  assert.equal(priceText(120450, 2), '1204.50');
  assert.equal(priceText(null, 2), '');
});

test('cells cannot run as formulas or break a row', () => {
  assert.equal(cell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(cell('+1'), "'+1");
  assert.equal(cell('-x'), "'-x");
  assert.equal(cell('@x'), "'@x");
  assert.equal(cell('Oat, milk'), '"Oat, milk"');
  assert.equal(cell('6" pie'), '"6"" pie"');
  assert.equal(cell(-3), '-3');
  assert.equal(cell(null), '');
});

test('the sheets list every batch and every entry', () => {
  const s = december();
  const b = batchesCSV(s, 2).split('\r\n');
  assert.equal(b.length, 1 + 5 + 1);
  assert.equal(b[1], 'milk,Dairy,2026-12-05,2026-12-01,10,1.20,closed,0,0,2026-12-06,4');
  assert.equal(b[3], 'yoghurt,Dairy,2026-12-20,2026-12-01,20,0.90,closed,0,50,2026-12-21,2');
  assert.equal(b[4], 'rice,Dry,2026-12-30,2026-12-01,8,,closed,0,0,2026-12-22,0');
  const a = actionsCSV(s, 2).split('\r\n');
  assert.equal(a.length, 1 + 7 + 1);
  assert.equal(a[1], '2026-12-06,milk,2026-12-05,Pulled,4,,,4.80');
  assert.equal(a[3], '2026-12-14,yoghurt,2026-12-20,Markdown,10,30,first,');
  assert.equal(a[6], '2026-12-22,rice,2026-12-30,Sold out,0,,,');
  assert.equal(a[7], '2026-12-11,rice,2026-12-10,Pulled,5,,,');
});
