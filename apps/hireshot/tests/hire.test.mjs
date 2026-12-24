import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as H from '../src/core/hire.ts';
import { MOST_VIEWS } from '../src/core/views.ts';
import {
  allBack,
  away,
  draft,
  fresh,
  id,
  must,
  NOW,
  returned,
  shotFor,
  why,
  withOut,
} from './support/hires.mjs';

const usd = (minor) => ({ minor, mark: '$', places: 2 });

test('a hire goes from collecting to away to deposit to closed, and each step follows from its data', () => {
  let h = fresh(1, 2, { deposit: usd(20000) });
  assert.equal(H.stageOf(h), 'collecting');
  h = must(H.finishOut(withOut(h), NOW));
  assert.equal(H.stageOf(h), 'away');
  h = must(H.finishBack(allBack(h), NOW));
  assert.equal(H.stageOf(h), 'deposit');
  h = must(H.settle(h, { kind: 'refunded', minor: 15000, at: NOW }));
  assert.equal(H.stageOf(h), 'closed');
  assert.equal(H.stageOf(returned()), 'closed', 'without a deposit a finished return is closed');
});

test('a hire needs a thing, a firm and at least one view, and its due time is not before pick-up', () => {
  const views = [{ id: id(9), name: 'Front', kind: 'side' }];
  assert.equal(why(H.create(draft({ thing: '  ' }), views, id(1))), 'no-thing');
  assert.equal(why(H.create(draft({ firm: '' }), views, id(1))), 'no-firm');
  assert.equal(why(H.create(draft(), [], id(1))), 'no-views');
  assert.equal(why(H.create(draft({ dueAt: NOW - 1 }), views, id(1))), 'due-early');
  assert.equal(why(H.create(draft({ deposit: usd(0) }), views, id(1))), 'sum-zero');
  assert.equal(why(H.create(draft({ thing: 'x'.repeat(200) }), views, id(1))), 'too-long');
  assert.equal(must(H.create(draft({ thing: ' Trailer ' }), views, id(1))).thing, 'Trailer');
});

test('no operation changes the hire it was given', () => {
  const h = away(1, 2);
  const before = structuredClone(h);
  H.shoot(h, 'back', h.views[0].id, shotFor(h));
  H.skip(h, h.views[1].id, 'dark', '');
  H.finishBack(h, NOW);
  assert.deepEqual(h, before);
});

test('views can be added and dropped only while collecting, names are unique and the list has an end', () => {
  let h = fresh(1, 1);
  assert.equal(why(H.addView(h, { id: id(50), name: ' v1 ', kind: 'side' }, NOW)), 'same-name');
  assert.equal(why(H.addView(h, { id: id(50), name: ' ', kind: 'side' }, NOW)), 'no-name');
  h = must(H.addView(h, { id: id(50), name: 'Bucket teeth', kind: 'other' }, NOW));
  assert.equal(h.views.at(-1).name, 'Bucket teeth');
  for (let i = h.views.length; i < MOST_VIEWS; i += 1)
    h = must(H.addView(h, { id: id(60 + i), name: `More ${i}`, kind: 'other' }, NOW));
  assert.equal(
    why(H.addView(h, { id: id(99), name: 'One more', kind: 'other' }, NOW)),
    'too-many-views',
  );
  const out = away(2, 2);
  assert.equal(why(H.addView(out, { id: id(98), name: 'Late', kind: 'other' }, NOW)), 'not-now');
  assert.equal(why(H.dropView(out, out.views[0].id)), 'not-now');
});

test('dropping a view names its picture file, and the last view stays', () => {
  const h = withOut(fresh(1, 2));
  const file = h.views[0].out.file;
  const result = H.dropView(h, h.views[0].id);
  assert.deepEqual(result.drop, [file]);
  assert.equal(result.hire.views.length, 1);
  assert.equal(why(H.dropView(result.hire, result.hire.views[0].id)), 'no-views');
});

test('a retake hands back the old file for deletion', () => {
  const h = withOut(fresh(1, 1));
  const old = h.views[0].out.file;
  const result = H.shoot(h, 'out', h.views[0].id, shotFor(h));
  assert.deepEqual(result.drop, [old]);
  assert.notEqual(result.hire.views[0].out.file, old);
});

test('outgoing pictures, marks and readings are locked once the walk-round is finished', () => {
  const h = away(1, 1);
  const [v] = h.views;
  assert.equal(why(H.shoot(h, 'out', v.id, shotFor(h))), 'not-now');
  assert.equal(why(H.setDamage(h, v.id, 'dent', NOW)), 'not-now');
  assert.equal(why(H.setReading(h, 'out', v.id, '120', NOW)), 'not-now');
  assert.equal(why(H.shoot(fresh(2, 1), 'back', id(200), shotFor(h))), 'not-now');
});

test('finishing the walk-round leaves out views without a picture and needs one picture', () => {
  let h = fresh(1, 3);
  assert.equal(why(H.finishOut(h, NOW)), 'no-picture');
  h = must(H.shoot(h, 'out', h.views[1].id, shotFor(h)));
  h = must(H.finishOut(h, NOW));
  assert.deepEqual(
    h.views.map((v) => v.name),
    ['V2'],
  );
});

test('the walk-round can be taken up again until the first view has come back', () => {
  const h = away(1, 2);
  assert.equal(H.stageOf(must(H.reopenOut(h))), 'collecting');
  assert.equal(why(H.reopenOut(must(H.skip(h, h.views[0].id, 'dark', '')))), 'not-now');
  assert.equal(why(H.reopenOut(must(H.shoot(h, 'back', h.views[0].id, shotFor(h))))), 'not-now');
});

test('a return is finished only when every view is matched or skipped with a reason', () => {
  let h = away(1, 2);
  h = must(H.shoot(h, 'back', h.views[0].id, shotFor(h)));
  assert.equal(why(H.finishBack(h, NOW)), 'still-open');
  assert.equal(why(H.skip(h, h.views[1].id, 'other', '  ')), 'no-reason');
  assert.equal(
    why(H.skip(h, h.views[0].id, 'dark', '')),
    'not-now',
    'a matched view is not skipped',
  );
  h = must(H.skip(h, h.views[1].id, 'other', 'Fence in the way'));
  h = must(H.finishBack(h, NOW));
  assert.equal(h.backAt, NOW);
  assert.equal(why(H.shoot(h, 'back', h.views[1].id, shotFor(h))), 'not-now');
});

test('a picture takes the place of a skip, and a changed mark needs both pictures', () => {
  let h = away(1, 1);
  const v = h.views[0].id;
  h = must(H.skip(h, v, 'dark', ''));
  assert.equal(why(H.setChanged(h, v, 'dent')), 'no-picture');
  h = must(H.shoot(h, 'back', v, shotFor(h)));
  assert.equal(h.views[0].skip, null);
  h = must(H.setChanged(h, v, ' New dent '));
  assert.equal(h.views[0].changed, 'New dent');
  assert.equal(must(H.setChanged(h, v, null)).views[0].changed, null);
  assert.equal(
    must(H.setChanged(h, v, '')).views[0].changed,
    '',
    'a mark without a note is a mark',
  );
});

test('a deposit is settled only after the return, within its amount, and can be reopened', () => {
  const out = away(1, 1, { deposit: usd(10000) });
  const refund = (minor) => ({ kind: 'refunded', minor, at: NOW });
  assert.equal(why(H.settle(out, refund(100))), 'not-now');
  const h = must(H.finishBack(allBack(out), NOW));
  assert.equal(why(H.settle(h, refund(0))), 'sum-zero');
  assert.equal(why(H.settle(h, refund(10001))), 'sum-high');
  assert.equal(why(H.settle(h, refund(10.5))), 'sum-zero');
  const kept = must(H.settle(h, { kind: 'kept', at: NOW }));
  assert.equal(H.stageOf(kept), 'closed');
  assert.equal(H.stageOf(must(H.unsettle(kept))), 'deposit');
  assert.equal(why(H.settle(returned(), refund(1))), 'not-now', 'no deposit, nothing to settle');
});

test('a finished return can be reopened while the deposit is not settled, and counts once', () => {
  const first = H.finishBack(allBack(away(1, 1)), NOW);
  assert.equal(first.task, true);
  const again = H.finishBack(must(H.reopenBack(first.hire)), NOW);
  assert.equal(again.task, false);
});

test('details can be changed, but not a deposit that has been settled', () => {
  const h = must(H.finishBack(allBack(away(1, 1, { deposit: usd(10000) })), NOW));
  assert.equal(
    must(H.amend(h, draft({ thing: 'Digger', deposit: usd(9000) }))).deposit.minor,
    9000,
  );
  const settled = must(H.settle(h, { kind: 'refunded', minor: 8000, at: NOW }));
  assert.equal(why(H.amend(settled, draft({ deposit: usd(9000) }))), 'not-now');
  assert.equal(
    must(H.amend(settled, draft({ thing: 'Digger', deposit: usd(10000) }))).thing,
    'Digger',
  );
});

test('pictures are cleared only from a closed hire; times and marks stay', () => {
  assert.equal(why(H.clearPictures(away(), NOW)), 'not-now');
  const h = returned(NOW, 1, 2);
  const result = H.clearPictures(h, NOW);
  assert.equal(result.drop.length, 4);
  assert.equal(result.hire.views[0].out.file, null);
  assert.equal(result.hire.views[0].out.at, NOW);
  assert.equal(result.hire.clearedAt, NOW);
  assert.equal(
    why(H.reopenBack(result.hire)),
    'not-now',
    'without pictures there is nothing to reopen',
  );
  assert.equal(why(H.clearPictures(result.hire, NOW)), 'not-now');
  assert.equal(
    why(H.amend(result.hire, draft({ deposit: usd(100) }))),
    'not-now',
    'it would open again',
  );
});
