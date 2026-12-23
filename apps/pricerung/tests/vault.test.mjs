import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVault } from '../src/domain/vault.ts';
import { EMPTY_BOOK, addItem, removeItem, saveQuote } from '../src/domain/book.ts';
import { makeBackup, parseBackup } from '../src/domain/backup.ts';

const base = { name: 'A', dim: 'weight', basis: 'lb', need: null, serving: null };
const input = { supplier: 'North', priceMinor: 9000, pack: { count: 1, size: 40, unit: 'lb' }, yieldPct: 100 };
/** A key-value store that can fail on the nth write, as a full disk or a kill would. */
const disk = (data = new Map()) => ({ data, failAt: Infinity, writes: 0,
  get(k) { return this.data.get(k) ?? null; },
  set(k, v) { if (++this.writes >= this.failAt) throw new Error('full'); this.data.set(k, v); },
  keys() { return [...this.data.keys()]; },
  remove(k) { if (++this.writes >= this.failAt) throw new Error('full'); this.data.delete(k); } });
const open = (d) => { const v = createVault(d); return { v, s: v.load() }; };
const three = ['a', 'b', 'c'].reduce((b, id) => addItem(b, { ...base, name: id }, id, 1), EMPTY_BOOK);
const seeded = () => { const d = disk(); const { v } = open(d); assert.ok(v.save(three, 'VND')); return d; };
const INDEX = 'pricerung.index.v1';

test('round trip keeps order and currency', () => {
  const { s } = open(seeded());
  assert.deepEqual([s.book, s.currency, s.lost, s.blocked], [three, 'VND', 0, false]);
});

test('an unreadable index blocks every write until the owner sets it aside', () => {
  for (const bad of ['["a', '{}', '[]', 'null', '{"entries":[1],"rev":1,"currency":"USD"}']) {
    const d = seeded();
    d.data.set(INDEX, bad);
    const before = new Map(d.data);
    const { v, s } = open(d);
    assert.equal(s.blocked, true, bad);
    assert.equal(v.save(addItem(EMPTY_BOOK, base, 'new', 1), 'USD'), false);
    assert.deepEqual(d.data, before);
    assert.equal(v.setAside('USD'), 'aside');
    assert.equal(d.data.get(`${INDEX}.unreadable`), bad);
    assert.equal(v.save(EMPTY_BOOK, 'USD'), true);
  }
});

test('a read error blocks writes too', () => {
  const d = seeded();
  const get = d.get;
  d.get = () => { throw new Error('busy'); };
  const { v, s } = open(d);
  assert.equal(s.blocked, true);
  assert.equal(v.save(EMPTY_BOOK, 'USD'), false);
  d.get = get;
  assert.equal(open(d).s.book.items.length, 3);
});

test('interrupted at any write, a replacement leaves the whole old book or the whole new one', () => {
  const next = saveQuote(removeItem(addItem(three, base, 'd', 2), 'b'), 'a', null, input, 'q', 3);
  for (let n = 1; n <= 12; n++) {
    const d = seeded();
    const { v } = open(d);
    d.writes = 0; d.failAt = n;
    const said = v.save(next, 'USD');
    d.failAt = Infinity;
    const { s } = open(d);
    assert.deepEqual([s.book, s.currency], said ? [next, 'USD'] : [three, 'VND'], `write ${n}`);
    assert.equal(s.lost, 0);
  }
});

test('a failed save is written by the next one', () => {
  const d = seeded();
  const { v } = open(d);
  const one = saveQuote(three, 'a', null, input, 'q', 3);
  d.failAt = d.writes + 1;
  assert.equal(v.save(one, 'VND'), false);
  d.failAt = Infinity;
  assert.equal(v.save(one, 'VND'), true);
  assert.deepEqual(open(d).s.book, one);
});

test('one unreadable item is kept on disk; restoring it does not duplicate it', () => {
  const d = seeded();
  const key = [...d.data.keys()].find((k) => k.includes('.b.'));
  d.data.set(key, '{broken');
  let { v, s } = open(d);
  assert.equal(s.lost, 1);
  assert.ok(v.save(addItem(s.book, base, 'd', 2), 'VND'));
  assert.equal(d.data.get(key), '{broken');
  assert.equal(open(d).s.lost, 1);
  assert.ok(v.save(three, 'VND'));
  ({ v, s } = open(d));
  assert.deepEqual([s.book, s.lost], [three, 0]);
  parseBackup(JSON.stringify(makeBackup(s.book, new Date(0))));
});

test('storage does not grow with repeated edits', () => {
  const d = seeded();
  const { v } = open(d);
  const size = d.data.size;
  let b = saveQuote(three, 'a', null, input, 'q', 3);
  for (let i = 0; i < 20; i++) { b = saveQuote(b, 'a', 'q', { ...input, priceMinor: 100 + i }, 'x', i); assert.ok(v.save(b, 'VND')); }
  assert.equal(d.data.size, size);
});

test('the largest price and amount the forms accept can be read back', () => {
  const d = disk();
  const { v } = open(d);
  const b = saveQuote(addItem(EMPTY_BOOK, { ...base, need: 1_000_000 * 3785.411784 }, 'a', 1), 'a', null, { ...input, priceMinor: 10_000_000_000 }, 'q', 1);
  assert.ok(v.save(b, 'VND'));
  assert.equal(open(d).s.lost, 0);
});

test('a failed save cleans up after itself, and a crash is swept at the next launch', () => {
  const d = seeded();
  const { v } = open(d);
  const size = d.data.size;
  const next = ['x', 'y', 'z'].reduce((b, id) => addItem(b, { ...base, name: id }, id, 1), EMPTY_BOOK);
  const set = d.set;
  let n = 0;
  d.set = function (k, val) { if (++n === 3) throw new Error('full'); set.call(this, k, val); };
  assert.equal(v.save(next, 'VND'), false);
  d.set = set;
  assert.equal(d.data.size, size);
  d.data.set('pricerung.item.v1.ghost.7', '{}');
  assert.deepEqual(open(d).s.book, three);
  assert.equal(d.data.size, size);
});

test('data set aside survives launches and a second set-aside; erase removes everything', () => {
  const d = seeded();
  const itemKeys = [...d.data.keys()].filter((k) => k.includes('.item.'));
  for (const bad of ['first', 'second']) { d.data.set(INDEX, bad); assert.equal(open(d).v.setAside('USD'), 'aside'); }
  const { v, s } = open(d);
  assert.deepEqual([s.blocked, s.aside], [false, true]);
  assert.ok(v.save(EMPTY_BOOK, 'USD'));
  open(d);
  const kept = [...d.data].filter(([k]) => k.includes('unreadable')).map(([, x]) => x);
  assert.ok(kept.includes('first') && kept.includes('second'));
  assert.ok(itemKeys.every((k) => d.data.has(k)));
  assert.ok(v.erase('USD'));
  assert.deepEqual([...d.data.keys()], [INDEX]);
});

test('erase clears items that could not be read', () => {
  const d = seeded();
  d.data.set([...d.data.keys()].find((k) => k.includes('.b.')), 'bad');
  const { v, s } = open(d);
  assert.equal(s.lost, 1);
  assert.ok(v.erase('VND'));
  assert.deepEqual([v.lostCount(), open(d).s.lost, d.data.size], [0, 0, 1]);
});

test('starting new lasts without a save, and a failed start changes nothing', () => {
  const d = seeded();
  d.data.set(INDEX, 'bad');
  const { v } = open(d);
  d.failAt = d.writes + 2;
  assert.equal(v.setAside('EUR'), 'failed');
  assert.equal(v.save(EMPTY_BOOK, 'EUR'), false);
  assert.equal(d.data.get(INDEX), 'bad');
  d.failAt = Infinity;
  assert.equal(v.setAside('EUR'), 'aside');
  assert.equal([...d.data.keys()].filter((k) => k.includes('unreadable')).length, 1, 'one copy, not one per try');
  const { s } = open(d);
  assert.deepEqual([s.blocked, s.book, s.currency], [false, EMPTY_BOOK, 'EUR']);
});

test('a book that is readable after all is not set aside', () => {
  const d = seeded();
  const get = d.get;
  d.get = () => { throw new Error('busy'); };
  const { v } = open(d);
  d.get = get;
  assert.equal(v.setAside('USD'), 'readable');
  assert.deepEqual([v.load().book, d.data.has(`${INDEX}.unreadable`)], [three, false]);
  assert.ok(v.save(three, 'VND'));
});

test('erase stopped at any write leaves nothing behind once it reports success', () => {
  for (let n = 1; n <= 8; n++) {
    const d = seeded();
    d.data.set(INDEX, 'bad');
    assert.equal(open(d).v.setAside('USD'), 'aside');
    const { v } = open(d);
    assert.ok(v.save(addItem(EMPTY_BOOK, base, 'new', 1), 'USD'));
    d.failAt = d.writes + n;
    const said = v.erase('USD');
    d.failAt = Infinity;
    const { s } = open(d);
    if (said) assert.deepEqual([[...d.data.keys()], s.aside], [[INDEX], false], `write ${n}`);
    else assert.equal(s.book.items.length, 1, `write ${n}`);
  }
});
