/** Findings of the second, independent review. The numbers are the reviewer's. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MOST_BYTES, readBackup, writeBackup } from '../src/domain/backup.ts';
import { barOf } from '../src/domain/bar.ts';
import * as book from '../src/domain/book.ts';
import { LONGEST, MOST_LINES, MOST_TESTS, readLine } from '../src/domain/check.ts';
import { byValue, byWeight, underBreakEven } from '../src/domain/costs.ts';
import { csvOf } from '../src/domain/csv.ts';
import { addDays, atHour } from '../src/domain/days.ts';
import { figures, inTotal, perUnit } from '../src/domain/figures.ts';
import { bookOf, historyOf } from '../src/domain/items.ts';
import * as names from '../src/domain/names.ts';
import { planNudge } from '../src/domain/nudges.ts';
import { reuse } from '../src/domain/reuse.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { sheetOf } from '../src/domain/sheet.ts';
import { readMoney, readWeight, writeWeight } from '../src/domain/typed.ts';
import { line, must, POUND, shoulder, shut, test1, TODAY } from './kit.mjs';

const plan = (tests, settings = {}, over = {}) =>
  planNudge({
    tests,
    today: TODAY,
    now: atHour(TODAY, 12),
    lastVisit: TODAY,
    usualHour: null,
    settings: { ...DEFAULT_SETTINGS, ...settings },
    history: [],
    allowed: true,
    ...over,
  });
let seed = 11;
const roll = (max) => (seed = (seed * 48271) % 2147483647) % max;

/** A ticket as somebody types it: the parts are chosen first, and the piece weighs exactly their sum. */
function typedTicket(unit, places, over = {}) {
  const parts = Array.from({ length: 1 + roll(10) }, () => 1 + roll(9_000));
  const text = (n) => (n / 10 ** places).toFixed(places);
  const read = (n) => readWeight(text(n), unit);
  return test1({
    unit,
    weight: read(parts.reduce((a, b) => a + b, 0)),
    lines: parts.map((p, i) => line('cut', `Cut ${i}`, read(p), 500)),
    ...over,
  });
}

test('1: one pound and one pound are two pounds', () => {
  const lb = (text) => readWeight(text, 'lb');
  const lines = [line('cut', 'A', lb('1.00'), 500), line('cut', 'B', lb('1.00'), 500)];
  const t = test1({ unit: 'lb', weight: lb('2.00'), lines, status: 'closed', closedOn: TODAY });
  const f = figures(t);
  assert.deepEqual([f.left, f.over, f.yield.value], [0, false, 1_000]);
  assert.equal(reuse(t, lb('4.00'), 100).ok, true);
});

test('1: a ticket that balances on paper balances everywhere, in pounds and in kilos', () => {
  for (let i = 0; i < 600; i += 1) {
    const [unit, places] = i % 2 ? ['lb', 2] : ['kg', 3];
    const t = typedTicket(unit, places);
    const f = figures(t);
    assert.deepEqual([f.left, f.over], [0, false]);
    assert.deepEqual([barOf(t).post, barOf(t).rest], [null, 0]);
    assert.equal(plan([t]), null, 'no nudge for a weight of nothing');
    const closed = { ...t, status: 'closed', closedOn: TODAY };
    assert.equal(reuse(closed, 1_000, 5).ok, true);
    assert.match(csvOf([closed]).split('\r\n')[1], unit === 'lb' ? /,£,0\.00,/ : /,£,0\.000,/);
    assert.doesNotMatch(sheetOf(closed, 'weight'), /too much|more weighed out/i);
    assert.deepEqual(must(readBackup(writeBackup([closed], DEFAULT_SETTINGS, new Date()))).tests, [
      closed,
    ]);
  }
});

test('1: prices per pound are exact', () => {
  const lb = (text) => readWeight(text, 'lb');
  assert.equal(inTotal(599, lb('12.50'), 'lb'), 7_488);
  assert.equal(perUnit(6_240, lb('8.00'), 'lb'), 780);
  const t = test1({
    unit: 'lb',
    cost: 6_000,
    weight: lb('10.00'),
    lines: [line('cut', 'Loin', lb('7.50'), 1_200), line('byproduct', 'Fat', lb('2.00'), 75)],
  });
  assert.equal(figures(t).sales, 9_150);
  assert.equal(must(byWeight(t)).value.perUnit, 780, '(60.00 - 1.50) / 7.5');
});

test('6: a price under break-even is named by weight only', () => {
  const t = shut({ cost: 12_000 });
  assert.ok(underBreakEven(t, 'weight').length > 0);
  assert.deepEqual(underBreakEven(t, 'value'), []);
  assert.equal(plan([t], { method: 'weight' }).kind, 'under');
  assert.equal(plan([t], { method: 'value' }), null);
  assert.doesNotMatch(sheetOf(t, 'value'), /Under break-even/);
  for (const file of ['../store.config.js', '../../../site/src/data/catalog.json'])
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /Either way you see/);
});

const faulty = (over = {}) =>
  shut({
    id: 'bad',
    date: '2026-12-23',
    supplier: 'Dodgy',
    lines: [line('cut', 'Roast', 12_000, 100)],
    ...over,
  });

test('7: a ticket with more out than in is not compared with the others', () => {
  const a = shut({ id: 'a', date: '2026-10-01', supplier: 'Hollis' });
  const b = shut({
    id: 'b',
    date: '2026-12-24',
    supplier: 'Marsh',
    lines: [line('cut', 'Roast', 8_000, 900)],
  });
  const h = historyOf([a, faulty(), b]);
  assert.deepEqual([h.best?.id, h.worst?.id], ['b', 'a']);
  assert.deepEqual(
    h.suppliers.map((s) => s.name),
    ['Marsh', 'Hollis'],
  );
  assert.deepEqual(
    h.rows.map((r) => [r.test.id, r.faulty]),
    [
      ['b', false],
      ['bad', true],
      ['a', false],
    ],
  );
  assert.equal(h.rows[0].change.yield, 100, 'against the last sound test');
  assert.equal(h.rows[1].change, null);
  const { items } = bookOf([a, faulty()]);
  assert.deepEqual([items[0].closed.length, items[0].sound.map((t) => t.id)], [2, ['a']]);
});

test('7: a faulty ticket names no price that is too low', () => {
  assert.equal(plan([faulty({ date: TODAY })]), null);
});

test('9: names already in the book are offered for a new test, newest first', () => {
  const tests = [
    shut({ id: '1', item: 'Lamb shoulder', supplier: 'Hollis', date: '2026-10-01' }),
    shut({ id: '2', item: 'lamb  Shoulder ', supplier: 'Marsh', date: '2026-11-01' }),
    shut({ id: '3', item: 'Brisket', supplier: '', date: '2026-12-01' }),
  ];
  assert.deepEqual(names.knownItems(tests, ''), ['Brisket', 'lamb  Shoulder']);
  assert.deepEqual(names.knownItems(tests, 'lam'), ['lamb  Shoulder']);
  assert.deepEqual(
    names.knownItems(tests, 'Lamb shoulders'),
    ['lamb  Shoulder'],
    'one letter too many',
  );
  assert.deepEqual(names.knownItems(tests, 'lamb shoulder'), [], 'it is that one already');
  assert.deepEqual(names.knownSuppliers(tests, ''), ['Marsh', 'Hollis']);
  const next = test1({ id: 'n', item: 'lamb  Shoulder' });
  assert.equal(names.suggest([...tests, next], next)[0].name, 'Roast');
  assert.equal(book.lastPrice([...tests, next], next, 'Roast', 'cut'), 1_450);
});

test('10: the weight in of a closed test does not move, the rest may', () => {
  const t = shut();
  const { item, supplier, date, weight, cost, note } = t;
  const details = { item, supplier, date, weight, cost, note };
  const edit = (tests, patch) => book.editTest(tests, 't1', { ...details, ...patch }, TODAY);
  assert.equal(edit([t], { weight: 11_000 }).fault, 'closed');
  assert.equal(must(edit([t], { cost: 9_000, supplier: 'Marsh' })).changed.cost, 9_000);
  assert.equal(must(edit([{ ...t, status: 'open' }], { weight: 11_000 })).changed.weight, 11_000);
  assert.equal(must(edit([t], {})).changed.lines, t.lines, 'lines stay as they are');
});

test('12: every tub of a cut has the same price, however it got there', () => {
  const t = test1({ lines: [line('cut', 'Dice', 500, 900)] });
  const added = must(book.addLine([t], 't1', line('cut', 'dice ', 300), TODAY)).changed;
  assert.deepEqual(
    added.lines.map((l) => l.price),
    [900, 900],
  );
  const two = test1({ lines: [line('cut', 'Dice', 500, 900), line('cut', 'Neck', 300, 400)] });
  const renamed = { ...two.lines[1], name: 'DICE' };
  const after = must(book.saveLine([two], 't1', renamed, TODAY)).changed;
  assert.deepEqual(
    after.lines.map((l) => l.price),
    [900, 900],
  );
  const split = test1({ lines: [line('cut', 'Dice', 500, 900), line('cut', 'dice', 300)] });
  assert.equal(readBackup(writeBackup([split], DEFAULT_SETTINGS, new Date())).why, 'price');
});

test('13: a cut priced at nothing is a cut without a price, and a price can be cleared', () => {
  const t = shoulder();
  const [roast, , bones] = t.lines;
  const price = (id, to) => must(book.setPrice([t], 't1', id, to, TODAY)).changed.lines;
  assert.equal(price(roast.id, 0)[0].price, null);
  assert.equal(price(roast.id, null)[0].price, null);
  assert.equal(price(bones.id, null)[2].price, 0);
  assert.equal(readLine(line('cut', 'Loin', 5, 0)).why, 'price');
  const cleared = { ...t, lines: price(roast.id, null) };
  assert.equal(byValue(cleared).why, 'price-missing');
  assert.equal(must(byWeight(cleared)).value.cuts[0].under, false);
});

test('14: one ticket is mentioned once in thirty days, whatever the reason', () => {
  const low = shut({ cost: 12_000, date: '2026-10-01', touchedOn: '2026-10-01' });
  const shownOn = addDays(TODAY, -5);
  const shown = (kind) => ({
    kind,
    subject: 't1',
    line: 0,
    day: shownOn,
    at: atHour(shownOn, 18),
    fate: 'answered',
  });
  for (const kind of ['open', 'under', 'stale'])
    assert.equal(plan([low], {}, { history: [shown(kind)] })?.day, addDays(shownOn, 30), kind);
});

test('16f: figures in other scripts are figures', () => {
  assert.equal(readWeight('٤٫٢٥', 'kg'), 4_250);
  assert.equal(readWeight('۱۲.۵', 'kg'), 12_500);
  assert.equal(readMoney('१९६.८०', POUND), 19_680);
  assert.equal(readMoney('４２', POUND), 4_200);
  assert.equal(readMoney('四', POUND), undefined);
});

test('16g: a price does not move a yield', () => {
  const at = (price) => {
    const lines = [line('cut', 'Roast', 7_000, 900), line('byproduct', 'Bone', 2_000, price)];
    const f = figures(test1({ lines }));
    return [f.yield.value, f.used.value, f.costPerCut.value];
  };
  assert.deepEqual(at(0), [700, 900, 1_143]);
  assert.deepEqual(at(500), at(0));
});

test('16h: the fullest book, in the widest script, is not refused for its size', () => {
  const wide = (n) => '肉'.repeat(n);
  const id = (a, b) => `${a}-${b}`.padEnd(36, '0');
  const lines = Array.from({ length: MOST_LINES }, (_, i) => ({
    ...line('cut', `${i}`.padEnd(2, '-') + wide(LONGEST.name - 2), 9_999_999, 999_999_999_999),
    id: id(i, 'line'),
  }));
  const one = shut({
    id: id(0, 'test'),
    item: wide(LONGEST.name),
    supplier: wide(LONGEST.name),
    note: wide(LONGEST.note),
    lines,
    createdAt: 1_798_000_000_000,
  });
  assert.equal(readLine(lines[0]).ok, true);
  const bytes = Buffer.byteLength(JSON.stringify(one)) * MOST_TESTS;
  assert.ok(bytes < MOST_BYTES, `${bytes} is over ${MOST_BYTES}`);
  assert.equal(
    readLine(line('cut', 'a\u0000b', 5)).why,
    'name',
    'control characters take six bytes',
  );
});

test('nobody is promised that a wrong figure is noticed', () => {
  for (const file of [
    '../store.config.js',
    '../DESIGN.md',
    '../BRIEF.md',
    '../../../site/src/pages/cutweigh/index.astro',
  ])
    assert.doesNotMatch(
      readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\s+/g, ' '),
      /typed wrong, you see it|misread (weight )?shows|missed or misread shows|missing or mistyped, and you find out/,
      file,
    );
});

test('a weight written out is the weight that was typed', () => {
  for (let n = 1; n < 50_000; n += 13) {
    const text = (n / 100).toFixed(2);
    assert.equal(writeWeight(readWeight(text, 'lb'), 'lb'), text);
  }
});
