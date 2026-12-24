import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupCurrency, backupText, parseBackup } from '../src/domain/backup.ts';
import { createLedger, split } from '../src/domain/ledger.ts';
import { sampleShop } from '../src/domain/sample.ts';
import { walkOn } from '../src/domain/walk.ts';
import { monthLosses, orderLess } from '../src/domain/losses.ts';
import { defaultSettings, parseSettings, regionOf } from '../src/domain/settings.ts';
import { EMPTY_SHOP, saveProduct, saveSection } from '../src/domain/shop.ts';
import { act, batch, product, section, shopOf } from './kit.mjs';

function busy() {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-05', 10, '2026-11-28');
  s = act(s, 'm1', 'pull', '2026-12-06', 4);
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 20, '2026-12-10');
  s = act(s, 'y1', 'markdown', '2026-12-24', 10, 30, 'first');
  return s;
}

/** A key-value store in memory that can be told to fail. */
function memory() {
  const map = new Map();
  const kv = {
    failOn: null,
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      if (kv.failOn && k.includes(kv.failOn)) throw new Error('disk full');
      map.set(k, v);
    },
    remove: (k) => map.delete(k),
    keys: () => [...map.keys()],
  };
  return { kv, map };
}

test('a backup comes back exactly', () => {
  const s = busy();
  assert.deepEqual(parseBackup(backupText(s, new Date(0))), s);
  assert.deepEqual(parseBackup(backupText(EMPTY_SHOP, new Date(0))), EMPTY_SHOP);
});

test('retired sections and products survive a backup with their batches', () => {
  let s = busy();
  s = saveProduct(s, product('milk', 'Dairy', 3, 120, { retired: true }));
  s = saveProduct(s, product('yoghurt', 'Dairy', 8, 90, { retired: true }));
  s = saveSection(s, section('Dairy', 1, { retired: true }));
  assert.deepEqual(parseBackup(backupText(s, new Date(0))), s);
});

test('a file that is not a whole, consistent backup is refused whole', () => {
  const good = JSON.parse(backupText(busy(), new Date(0)));
  const broken = (change) => {
    const copy = structuredClone(good);
    change(copy);
    return JSON.stringify(copy);
  };
  const cases = [
    'not json',
    '[]',
    broken((c) => (c.app = 'other')),
    broken((c) => (c.version = 2)),
    broken((c) => delete c.shop.actions),
    broken((c) => (c.shop.batches[0].productId = 'ghost')),
    broken((c) => (c.shop.batches[0].date = '2026-02-31')),
    broken((c) => (c.shop.batches[0].qty = 2.5)),
    broken((c) => (c.shop.actions[0].batchId = 'ghost')),
    broken((c) => (c.shop.actions[0].left = 11)),
    broken((c) => (c.shop.actions[1].kind = 'burn')),
    broken((c) => (c.shop.actions[1].pct = 120)),
    broken((c) => c.shop.products.push(c.shop.products[0])),
    broken((c) => (c.shop.products[1].name = 'MILK')),
    broken((c) => (c.shop.products[0].sectionId = 'ghost')),
    broken((c) => (c.shop.sections[0].name = '')),
    broken((c) =>
      c.shop.actions.push({ ...c.shop.actions[0], id: 'again', at: c.shop.actions[0].at + 1 }),
    ),
  ];
  for (const raw of cases)
    assert.throws(
      () => parseBackup(raw),
      /not a Shelfdue backup that can be read/,
      raw.slice(0, 60),
    );
});

test('the ledger saves, reloads and rewrites only the months that changed', () => {
  const { kv, map } = memory();
  const ledger = createLedger(kv);
  assert.deepEqual(ledger.load(), { shop: EMPTY_SHOP, blocked: false });
  const s = busy();
  assert.equal(ledger.save(s), true);
  assert.deepEqual(Object.keys(split(s)).sort(), ['2026-11', '2026-12', 'setup']);
  const november = [...map.keys()].find((k) => k.includes('2026-11'));
  const next = act(s, 'y1', 'pull', '2026-12-31', 3);
  assert.equal(ledger.save(next), true);
  assert.ok(map.has(november), 'the untouched month keeps its key');
  assert.equal([...map.keys()].filter((k) => k.includes('.part.')).length, 3);
  assert.deepEqual(createLedger(kv).load(), { shop: next, blocked: false });
});

test('a refused write changes nothing', () => {
  const { kv } = memory();
  const ledger = createLedger(kv);
  ledger.load();
  const s = busy();
  ledger.save(s);
  const before = JSON.stringify(kv.keys().sort());
  kv.failOn = 'index';
  assert.equal(ledger.save(act(s, 'y1', 'pull', '2026-12-31', 3)), false);
  kv.failOn = null;
  assert.equal(JSON.stringify(kv.keys().sort()), before);
  assert.deepEqual(createLedger(kv).load().shop, s);
});

test('unreadable data blocks writing until it is set aside, and is kept', () => {
  const { kv, map } = memory();
  const first = createLedger(kv);
  first.load();
  first.save(busy());
  const part = [...map.keys()].find((k) => k.includes('2026-12'));
  map.set(part, '{"batches": "no"}');
  const ledger = createLedger(kv);
  assert.deepEqual(ledger.load(), { shop: EMPTY_SHOP, blocked: true });
  assert.equal(ledger.save(shopOf()), false);
  assert.equal(ledger.hasAside(), false);
  assert.equal(ledger.setAside(), true);
  assert.deepEqual(ledger.load(), { shop: EMPTY_SHOP, blocked: false });
  assert.equal(ledger.hasAside(), true);
  assert.equal(ledger.save(shopOf()), true);
  assert.ok(map.has(part), 'the unreadable part is still on the device');
  assert.deepEqual(createLedger(kv).load().shop, shopOf());
  assert.equal(ledger.erase(), true);
  assert.deepEqual(kv.keys(), []);
});

test('a month emptied by deleting its batches is removed from the device', () => {
  const { kv, map } = memory();
  const ledger = createLedger(kv);
  ledger.load();
  const s = busy();
  ledger.save(s);
  ledger.save({ ...s, batches: s.batches.slice(1), actions: s.actions.slice(1) });
  assert.equal(
    [...map.keys()].some((k) => k.includes('2026-11')),
    false,
  );
});

test('settings start from the region of the phone', () => {
  assert.equal(regionOf('en-US'), 'US');
  assert.equal(regionOf('en_GB'), 'GB');
  assert.equal(regionOf('zh-Hant-TW'), 'TW');
  assert.equal(regionOf('en'), null);
  const us = defaultSettings('US');
  assert.deepEqual([us.order, us.currency.symbol, us.currency.decimals], ['MDY', '$', 2]);
  const de = defaultSettings('DE');
  assert.deepEqual([de.order, de.currency.symbol], ['DMY', '€']);
  assert.deepEqual(defaultSettings('VN').currency, { symbol: '₫', decimals: 0 });
  assert.deepEqual(defaultSettings(null).currency, { symbol: '', decimals: 2 });
  assert.deepEqual(us.nudges, { walk: false, month: false, quiet: false, hour: 8 });
});

test('saved settings keep what is valid and default the rest', () => {
  const d = defaultSettings('GB');
  assert.deepEqual(parseSettings(null, 'GB'), d);
  assert.deepEqual(parseSettings('{{', 'GB'), d);
  assert.deepEqual(parseSettings(JSON.stringify(d), 'US'), d);
  const odd = parseSettings(
    JSON.stringify({
      order: 'YMD',
      currency: { symbol: 'LONGER', decimals: 3 },
      firstPct: 0,
      finalPct: 60,
      nudges: { walk: true, hour: 23 },
      log: {
        planned: [{ kind: 'walk', at: 5, tag: '2026-12-25' }, { kind: 'spam', at: 1, tag: '' }, 7],
      },
    }),
    'GB',
  );
  assert.deepEqual(
    [odd.order, odd.currency, odd.firstPct, odd.finalPct],
    ['DMY', d.currency, 30, 60],
  );
  assert.deepEqual(odd.nudges, { walk: true, month: false, quiet: false, hour: 8 });
  assert.deepEqual(odd.log.planned, [{ kind: 'walk', at: 5, tag: '2026-12-25', line: 0 }]);
});

test('the sample shop for screenshots is valid on any day and shows every state', () => {
  for (const today of ['2026-12-24', '2027-01-01', '2028-02-29', '2027-03-28']) {
    const s = sampleShop(today);
    assert.deepEqual(parseBackup(backupText(s, new Date(0))), s);
    const w = walkOn(s, today);
    assert.ok(w.pull >= 1 && w.final >= 1 && w.first >= 1, today);
    assert.ok(orderLess(s, today).length >= 1, today);
    assert.ok(monthLosses(s, today.slice(0, 7)).closed + monthLosses(s, '2026-12').closed >= 0);
  }
});

test('a backup carries the price format its amounts were typed in', () => {
  const shop = busy();
  const raw = backupText(shop, new Date(0), { symbol: '$', decimals: 2 });
  assert.deepEqual(parseBackup(raw), shop);
  assert.deepEqual(backupCurrency(raw), { symbol: '$', decimals: 2 });
  assert.equal(backupCurrency(backupText(busy(), new Date(0))), null);
  assert.equal(backupCurrency('{"currency":{"symbol":"LONGER","decimals":2}}'), null);
  assert.equal(backupCurrency('{"currency":{"symbol":"$","decimals":3}}'), null);
  assert.equal(backupCurrency('nope'), null);
});

test('an entry whose batch is missing is refused, and a long log is read in one pass', () => {
  const good = JSON.parse(backupText(busy(), new Date(0)));
  good.shop.batches.pop();
  assert.throws(() => parseBackup(JSON.stringify(good)), /not a Shelfdue backup/);
  let s = shopOf();
  for (let i = 0; i < 3000; i += 1) {
    s = batch(s, `b${i}`, 'milk', '2026-12-30', 5, '2026-12-01');
  }
  const actions = s.batches.flatMap((b, i) => [
    {
      id: `x${i}`,
      batchId: b.id,
      kind: 'markdown',
      day: '2026-12-28',
      at: 2e12 + i,
      left: 4,
      pct: 30,
      step: 'first',
    },
    {
      id: `y${i}`,
      batchId: b.id,
      kind: 'pull',
      day: '2026-12-31',
      at: 3e12 + i,
      left: 2,
      pct: 0,
      step: null,
    },
  ]);
  const big = { ...s, actions };
  const started = Date.now();
  assert.equal(parseBackup(backupText(big, new Date(0))).actions.length, 6000);
  assert.ok(Date.now() - started < 1500, `took ${Date.now() - started} ms`);
});

test('a delete that fails part-way never leaves a log pointing at missing parts', () => {
  const { kv, map } = memory();
  const ledger = createLedger(kv);
  ledger.load();
  ledger.save(busy());
  const remove = kv.remove;
  let calls = 0;
  kv.remove = (k) => {
    calls += 1;
    if (calls === 2) throw new Error('busy');
    return remove(k);
  };
  assert.equal(ledger.erase(), true);
  kv.remove = remove;
  assert.equal(ledger.save(shopOf()), true);
  assert.deepEqual(createLedger(kv).load(), { shop: shopOf(), blocked: false });
  assert.ok(map.size >= 2);
});
