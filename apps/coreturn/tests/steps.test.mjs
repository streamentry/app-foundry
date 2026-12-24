import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  credit,
  dropCore,
  dropSupplier,
  EMPTY_SHOP,
  handOver,
  lose,
  pull,
  saveCore,
  saveSupplier,
  stepBack,
  stepOf,
  backAsks,
  dayFor,
  vanDay,
  unpull,
} from '../src/logic/shop.ts';
import { oneAtATime } from '../src/logic/pace.ts';
import { busyShop, draft, find, must, supplier, TODAY, twoSuppliers } from './support/shop.mjs';

const fault = (r) => (r.ok ? 'ok' : r.fault);
const one = (step = 'job', over = {}) => must(saveCore(twoSuppliers(), draft(over), step, TODAY));

test('a core goes job, van, credit, credited, one step at a time', () => {
  let s = one();
  assert.equal(stepOf(find(s, 'alt')), 'job');
  s = must(pull(s, 'alt', TODAY, TODAY));
  assert.equal(stepOf(find(s, 'alt')), 'van');
  s = must(handOver(s, ['alt'], TODAY, 'CR-1', TODAY));
  assert.equal(stepOf(find(s, 'alt')), 'credit');
  assert.equal(find(s, 'alt').reference, 'CR-1');
  s = must(credit(s, 'alt', 4500, TODAY, TODAY));
  assert.equal(stepOf(find(s, 'alt')), 'credited');
});

test('no step can be skipped or taken twice', () => {
  const job = one();
  assert.equal(fault(handOver(job, ['alt'], TODAY, '', TODAY)), 'wrong-step');
  assert.equal(fault(credit(job, 'alt', 4500, TODAY, TODAY)), 'wrong-step');
  const van = one('van');
  assert.equal(fault(pull(van, 'alt', TODAY, TODAY)), 'wrong-step');
  assert.equal(fault(credit(van, 'alt', 4500, TODAY, TODAY)), 'wrong-step');
  const gone = must(lose(van, 'alt', 'kept', '', TODAY, TODAY));
  assert.equal(fault(lose(gone, 'alt', 'kept', '', TODAY, TODAY)), 'wrong-step');
  assert.equal(fault(pull(gone, 'nobody', TODAY, TODAY)), 'gone');
});

test('a credit may be smaller than the charge, never nothing and never more', () => {
  const back = must(handOver(one('van'), ['alt'], TODAY, '', TODAY));
  assert.deepEqual(find(must(credit(back, 'alt', 3000, TODAY, TODAY)), 'alt').end, {
    kind: 'credited',
    day: TODAY,
    amount: 3000,
  });
  assert.equal(fault(credit(back, 'alt', 0, TODAY, TODAY)), 'nothing-received');
  assert.equal(fault(credit(back, 'alt', 4501, TODAY, TODAY)), 'more-than-charge');
  assert.equal(fault(credit(back, 'alt', 45.5, TODAY, TODAY)), 'bad-sum');
});

test('a core can be lost from any open step, with its reason', () => {
  for (const s of [one(), one('van'), must(handOver(one('van'), ['alt'], TODAY, '', TODAY))]) {
    const after = must(lose(s, 'alt', 'refused', ' cracked housing ', TODAY, TODAY));
    assert.equal(stepOf(find(after, 'alt')), 'lost');
    assert.deepEqual(find(after, 'alt').end, {
      kind: 'lost',
      day: TODAY,
      why: 'refused',
      note: 'cracked housing',
    });
  }
});

test('days cannot lie in the future or run backwards', () => {
  const s = one('van');
  assert.equal(fault(handOver(s, ['alt'], '2026-12-26', '', TODAY)), 'future-day');
  assert.equal(fault(handOver(s, ['alt'], '2026-11-30', '', TODAY)), 'day-order');
  assert.equal(
    fault(saveCore(twoSuppliers(), draft({ bought: '2026-12-26', returnBy: null }), 'job', TODAY)),
    'future-day',
  );
  assert.equal(
    fault(saveCore(twoSuppliers(), draft({ returnBy: '2026-11-30' }), 'job', TODAY)),
    'day-order',
  );
  const back = must(handOver(s, ['alt'], '2026-12-20', '', TODAY));
  assert.equal(fault(credit(back, 'alt', 4500, '2026-12-19', TODAY)), 'day-order');
});

test('a hand-over written up late keeps the day in the van for a step back', () => {
  const van = one('van');
  const back = must(handOver(van, ['alt'], '2026-12-10', '', TODAY));
  assert.equal(vanDay(find(back, 'alt')), '2026-12-10', 'shown no later than the hand-over');
  assert.equal(find(back, 'alt').returned, '2026-12-10');
  assert.deepEqual(must(stepBack(back, 'alt', 'credit')), van);
});

test('a second touch on Step back does not take back a second step', () => {
  const back = must(handOver(one('van'), ['alt'], TODAY, '', TODAY));
  const once = must(stepBack(back, 'alt', 'credit'));
  assert.equal(fault(stepBack(once, 'alt', 'credit')), 'wrong-step');
  assert.equal(stepOf(find(once, 'alt')), 'van');
});

test('west across midnight, today may lie behind the trail and a step still works', () => {
  const before = '2026-12-24';
  const core = () => find(s, 'alt');
  let s = must(handOver(one('van'), ['alt'], TODAY, '', TODAY));
  assert.equal(dayFor(core(), before), TODAY);
  assert.equal(dayFor(core(), '2026-12-28'), '2026-12-28');
  s = must(credit(s, 'alt', 4500, dayFor(core(), before), before));
  assert.equal(stepOf(core()), 'credited');
  const job = one('job', { bought: TODAY });
  const pulled = must(pull(job, 'alt', dayFor(find(job, 'alt'), before), before));
  assert.equal(stepOf(find(pulled, 'alt')), 'van');
  // One day, because that is all a flight can do.
  assert.equal(fault(lose(job, 'alt', 'kept', '', TODAY, '2026-12-23')), 'future-day');
  assert.equal(
    fault(lose(one(), 'alt', 'kept', '', TODAY, before)),
    'future-day',
    'no reason for tomorrow',
  );
});

test('one hand-over takes several cores or none of them', () => {
  const s = busyShop();
  const both = must(handOver(s, ['sta', 'cal'], TODAY, 'A7', TODAY));
  assert.deepEqual(
    ['sta', 'cal'].map((id) => stepOf(find(both, id))),
    ['credit', 'credit'],
  );
  assert.equal(fault(handOver(s, ['sta', 'alt'], TODAY, '', TODAY)), 'wrong-step');
  assert.equal(fault(handOver(s, [], TODAY, '', TODAY)), 'nothing-ticked');
});

test('every step can be taken back, and lands where it came from', () => {
  let s = must(
    credit(must(handOver(one('van'), ['alt'], TODAY, 'CR-1', TODAY)), 'alt', 4500, TODAY, TODAY),
  );
  const seen = [];
  for (let i = 0; i < 3; i += 1) {
    s = must(stepBack(s, 'alt', stepOf(find(s, 'alt'))));
    seen.push(stepOf(find(s, 'alt')));
  }
  assert.deepEqual(seen, ['credit', 'van', 'job']);
  assert.equal(find(s, 'alt').reference, '');
  assert.equal(fault(stepBack(s, 'alt', 'job')), 'wrong-step');
  const lost = must(lose(one('van'), 'alt', 'late', '', TODAY, TODAY));
  assert.equal(stepOf(find(must(stepBack(lost, 'alt', 'lost')), 'alt')), 'van');
});

test('a core needs a supplier, a part and a charge', () => {
  const s = twoSuppliers();
  const save = (over) => fault(saveCore(s, draft(over), 'job', TODAY));
  assert.equal(save({ part: '  ' }), 'no-part');
  assert.equal(save({ supplierId: 'x' }), 'no-supplier');
  assert.equal(save({ charge: 0 }), 'bad-sum');
  assert.equal(save({ charge: 1.5 }), 'bad-sum');
  assert.equal(save({ part: 'x'.repeat(81) }), 'too-long');
  assert.equal(save({ bought: '2026-02-30' }), 'bad-day');
  assert.equal(
    find(must(saveCore(s, draft({ part: '  Alternator ', job: ' Golf ' }), 'job', TODAY)), 'alt')
      .part,
    'Alternator',
  );
});

test('editing keeps the step and cannot break what was closed', () => {
  const s = busyShop();
  const after = must(
    saveCore(
      s,
      draft({ id: 'sta', part: 'Starter motor', charge: 3500, loggedAt: 99 }),
      'job',
      TODAY,
    ),
  );
  assert.equal(stepOf(find(after, 'sta')), 'van');
  assert.equal(find(after, 'sta').charge, 3500);
  assert.equal(find(after, 'sta').loggedAt, 1);
  assert.equal(after.cores.length, s.cores.length);
  const tur = { ...find(s, 'tur') };
  assert.equal(fault(saveCore(s, { ...tur, charge: 14000 }, 'job', TODAY)), 'more-than-charge');
  assert.equal(fault(saveCore(s, { ...tur, bought: '2026-10-06' }, 'job', TODAY)), 'day-order');
});

test('suppliers have one name each and stay while cores hang on them', () => {
  const s = busyShop();
  assert.equal(
    fault(saveSupplier(s, supplier({ id: 'n2', name: ' northside parts ' }))),
    'name-taken',
  );
  assert.equal(fault(saveSupplier(s, supplier({ id: 'n2', name: ' ' }))), 'no-name');
  assert.equal(fault(saveSupplier(s, supplier({ windowDays: 0 }))), 'bad-window');
  assert.equal(fault(saveSupplier(s, supplier({ windowDays: 731 }))), 'bad-window');
  assert.equal(must(saveSupplier(s, supplier({ name: 'Northside' }))).suppliers.length, 2);
  assert.equal(fault(dropSupplier(s, 'north')), 'supplier-in-use');
  assert.equal(must(dropSupplier(twoSuppliers(), 'north')).suppliers.length, 1);
});

test('a new window leaves the days on older tags alone', () => {
  const s = must(saveSupplier(busyShop(), supplier({ windowDays: 10 })));
  assert.equal(find(s, 'alt').returnBy, '2026-12-31');
});

test('nothing is changed in place', () => {
  const s = busyShop();
  const before = JSON.stringify(s);
  pull(s, 'alt', TODAY, TODAY);
  handOver(s, ['sta', 'cal'], TODAY, '', TODAY);
  lose(s, 'alt', 'kept', '', TODAY, TODAY);
  dropCore(s, 'alt');
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(EMPTY_SHOP, { suppliers: [], cores: [] });
  assert.equal(find(must(dropCore(s, 'alt')), 'alt'), undefined);
});

test('undoing a move to the van never touches a hand-over or a credit', () => {
  const van = one('van');
  assert.equal(stepOf(find(must(unpull(van, 'alt')), 'alt')), 'job');
  const back = must(handOver(van, ['alt'], TODAY, 'CR-1', TODAY));
  assert.equal(fault(unpull(back, 'alt')), 'wrong-step');
  assert.equal(fault(unpull(must(credit(back, 'alt', 4500, TODAY, TODAY)), 'alt')), 'wrong-step');
  assert.equal(fault(unpull(one(), 'alt')), 'wrong-step');
});

test('every step but the move to the van asks before it is taken back', () => {
  const s = busyShop();
  assert.deepEqual(
    ['alt', 'sta', 'rac', 'tur', 'bat'].map((id) => backAsks(find(s, id))),
    [false, false, true, true, true],
  );
  assert.equal(
    backAsks({ ...find(s, 'rac'), reference: '' }),
    true,
    'the day alone is worth asking',
  );
});

test('two quick touches move one core, two slow ones two', () => {
  const free = oneAtATime(500);
  assert.deepEqual([1000, 1100, 1499, 1501, 1900, 2001].map(free), [
    true,
    false,
    false,
    true,
    false,
    true,
  ]);
  assert.equal(oneAtATime(500)(5), true);
  const back = oneAtATime(500);
  back(9000);
  assert.equal(back(100), true, 'a clock that was set back does not lock the button');
});
