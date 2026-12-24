import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  windowLabel,
  partChoices,
  stubOf,
  supplierChoices,
  sayTag,
  windowEnd,
} from '../src/logic/tag.ts';
import { USUAL } from '../src/logic/prefs.ts';
import { EMPTY_SHOP, saveCore } from '../src/logic/shop.ts';
import { busyShop, draft, find, must, supplier, TODAY } from './support/shop.mjs';

const stub = (id, today = TODAY, prefs = USUAL) => {
  const { figure, unit, mood } = stubOf(find(busyShop(), id), today, prefs);
  return [figure, unit, mood];
};

test('the stub counts down, names the last day and says when it is over', () => {
  assert.deepEqual(stub('alt'), ['6', 'days left', 'soon']);
  assert.deepEqual(stub('alt', '2026-12-30'), ['1', 'day left', 'soon']);
  assert.deepEqual(stub('alt', '2026-12-31'), ['0', 'last day', 'soon']);
  assert.deepEqual(stub('alt', '2026-12-10'), ['21', 'days left', 'fine']);
  assert.deepEqual(stub('sta'), ['5', 'days over', 'over']);
  assert.deepEqual(stub('sta', '2026-12-21'), ['1', 'day over', 'over']);
  assert.deepEqual(stub('cal'), [null, 'no window', 'open']);
});

test('once handed over, the stub counts the wait for the credit', () => {
  assert.deepEqual(stub('rac', '2026-12-03'), ['1', 'day waiting', 'open']);
  assert.deepEqual(stub('rac'), ['23', 'days waiting', 'soon']);
  assert.deepEqual(stub('tur'), [null, 'credited', 'good']);
  assert.deepEqual(stub('bat'), [null, 'lost', 'over']);
});

test('a tag is read as one sentence', () => {
  assert.equal(
    sayTag(find(busyShop(), 'sta'), 'Northside Parts', TODAY, USUAL),
    'Starter, Northside Parts, $30.00, window over by 5 days, receipt 4480, White van, Ortiz',
  );
  assert.equal(
    sayTag(find(busyShop(), 'cal'), 'Mill Road Auto', TODAY, USUAL),
    'Brake caliper, Mill Road Auto, $60.50, no window',
  );
});

test('parts the owner buys come first, then the usual ones, each once', () => {
  assert.deepEqual(partChoices(EMPTY_SHOP).slice(0, 2), ['Alternator', 'Starter']);
  let s = busyShop();
  s = must(saveCore(s, draft({ id: 'n1', part: 'Injector' }), 'job', TODAY));
  s = must(saveCore(s, draft({ id: 'n2', part: 'injector ' }), 'job', TODAY));
  const choices = partChoices(s);
  assert.equal(choices[0].toLowerCase(), 'injector');
  assert.equal(new Set(choices.map((c) => c.toLowerCase())).size, choices.length);
  assert.ok(choices.length <= 8);
});

test('the supplier used last stands first', () => {
  const s = must(
    saveCore(busyShop(), draft({ id: 'n1', supplierId: 'mill', loggedAt: 50 }), 'job', TODAY),
  );
  assert.deepEqual(
    supplierChoices(s).map((x) => x.id),
    ['mill', 'north'],
  );
});

test('the last day of a window comes from the supplier', () => {
  assert.equal(windowEnd(supplier(), '2026-12-15'), '2027-01-14');
  assert.equal(windowEnd(supplier({ windowDays: null }), '2026-12-15'), null);
  assert.equal(windowEnd(undefined, '2026-12-15'), null);
  assert.equal(windowEnd(supplier({ windowDays: 0 }), '2026-12-15'), null, 'still being typed');
});

test('the label of a window stays within three words, also across new year', () => {
  for (const end of ['2026-12-31', '2027-01-14', '2028-02-29', null])
    assert.ok(windowLabel(end, TODAY).split(' ').length <= 3, windowLabel(end, TODAY));
  assert.match(windowLabel('2027-01-14', TODAY), /14 Jan 2027/);
});
