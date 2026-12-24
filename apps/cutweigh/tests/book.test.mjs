/** Changing the book, and what it refuses. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as book from '../src/domain/book.ts';
import { suggest } from '../src/domain/names.ts';
import { line, must, shoulder, shut, test1, TODAY } from './kit.mjs';

const at = (r, id = 't1') => must(r).tests.find((t) => t.id === id);

test('a line goes on an open ticket and nothing else changes', () => {
  const before = [test1({ touchedOn: '2026-12-01' }), test1({ id: 't2' })];
  const copy = structuredClone(before);
  const r = book.addLine(before, 't1', line('cut', 'Loin', 500), TODAY);
  assert.equal(at(r).lines.length, 1);
  assert.equal(at(r).touchedOn, TODAY);
  assert.equal(must(r).tests[1], before[1]);
  assert.deepEqual(before, copy, 'the old book is untouched');
});

test('what is refused', () => {
  const tests = [test1(), shut({ id: 'c' })];
  const add = (id, l) => book.addLine(tests, id, l, TODAY).fault;
  assert.equal(add('ghost', line('cut', 'Loin', 5)), 'missing');
  assert.equal(add('c', line('cut', 'Loin', 5)), 'closed');
  assert.equal(add('t1', line('cut', '  ', 5)), 'name');
  assert.equal(add('t1', line('cut', 'Loin', 0)), 'weight');
  assert.equal(add('t1', line('cut', 'Loin', 1.5)), 'weight');
  assert.equal(add('t1', line('waste', 'Waste', 5, 100)), 'price');
  assert.equal(add('t1', line('byproduct', 'Fat', 5, null)), 'price');
  const full = [
    test1({ lines: Array.from({ length: book.MOST_LINES }, () => line('cut', 'x', 1)) }),
  ];
  assert.equal(book.addLine(full, 't1', line('cut', 'Loin', 5), TODAY).fault, 'too-many');
  assert.equal(book.saveTest(tests, test1({ id: 'n', weight: 0 })).fault, 'weight');
  assert.equal(book.saveTest(tests, test1({ id: 'n', item: '' })).fault, 'name');
  assert.equal(book.saveTest(tests, test1({ id: 'n', cost: -1 })).fault, 'cost');
  assert.equal(book.saveTest(tests, test1({ id: 'n', date: '2026-02-30' })).fault, 'date');
  assert.equal(book.close(tests, 't1', TODAY).fault, 'nothing-weighed');
});

test('a line can be changed and taken back while the ticket is open', () => {
  const t = shoulder();
  const [roast] = t.lines;
  assert.equal(
    at(book.saveLine([t], 't1', { ...roast, weight: 4_000 }, TODAY)).lines[0].weight,
    4_000,
  );
  assert.equal(at(book.removeLine([t], 't1', roast.id, TODAY)).lines.length, 3);
  assert.equal(
    book.removeLine([{ ...t, status: 'closed' }], 't1', roast.id, TODAY).fault,
    'closed',
  );
});

test('closing keeps the first day, also after opening again', () => {
  const closed = at(book.close([shoulder()], 't1', '2026-12-20'));
  assert.deepEqual([closed.status, closed.closedOn], ['closed', '2026-12-20']);
  const open = at(book.reopen([closed], 't1', TODAY));
  assert.deepEqual([open.status, open.closedOn], ['open', '2026-12-20']);
  assert.equal(at(book.close([open], 't1', TODAY)).closedOn, '2026-12-20');
});

test('a price can change on a closed ticket, for every tub of that cut', () => {
  const t = shut({
    lines: [line('cut', 'Dice', 5), line('cut', 'dice', 5), line('cut', 'Roast', 5)],
  });
  const after = at(book.setPrice([t], 't1', t.lines[0].id, 900, TODAY));
  assert.deepEqual(
    after.lines.map((l) => l.price),
    [900, 900, null],
  );
  assert.equal(book.setPrice([shut()], 't1', shut().lines.at(-1).id, 5, TODAY).ok, false);
});

test('the price of last time comes along, in the same unit and currency only', () => {
  const old = shut({ id: 'old', date: '2026-11-01' });
  const price = (t, name, kind = 'cut') => book.lastPrice([old, t], t, name, kind);
  assert.equal(price(test1(), 'roast'), 1_450);
  assert.equal(price(test1(), 'Bones', 'byproduct'), 200);
  assert.equal(price(test1(), 'Neck'), null);
  assert.equal(price(test1(), 'Fat', 'byproduct'), 0);
  assert.equal(price(test1(), 'Waste', 'waste'), null);
  assert.equal(price(test1({ unit: 'lb' }), 'Roast'), null);
  assert.equal(price(test1({ money: { symbol: '€', decimals: 2 } }), 'Roast'), null);
  assert.equal(price(test1({ lines: [line('cut', 'Roast', 5, 1_600)] }), 'Roast'), 1_600);
});

test('names: what this item still misses, then the other names, then a short general list', () => {
  const old = shut({ id: 'old', date: '2026-11-01' });
  const other = shut({ id: 'o2', item: 'Brisket', lines: [line('cut', 'Point', 5)] });
  const t = test1({ lines: [line('cut', 'Roast', 5_000)] });
  const names = suggest([old, other, t], t);
  assert.deepEqual(
    names.slice(0, 5).map((n) => n.name),
    ['Dice', 'Bones', 'Waste', 'Point', 'Roast'],
  );
  assert.equal(names[1].kind, 'byproduct');
  const first = suggest([test1()], test1()).map((n) => n.name);
  assert.deepEqual(first, ['Loin', 'Shoulder', 'Trim', 'Bone', 'Fat', 'Waste']);
  const keys = names.map((n) => `${n.kind} ${n.name.toLowerCase()}`);
  assert.equal(new Set(keys).size, keys.length, 'no name twice');
});
