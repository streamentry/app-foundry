/** Faults that the independent review found. Each test was seen failing before its fix. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { lawn, part, picture, TODAY } from './support/lawn.mjs';
import { addView, editView, mark, Refusal, savePart, walked } from '../src/yard/change.ts';
import { momentOf } from '../src/yard/day.ts';
import { setSeasonDate } from '../src/yard/season.ts';
import * as walks from '../src/yard/walk.ts';
import { LINES } from '../src/nudge/lines.ts';
import { EMPTY_MEMORY } from '../src/nudge/memory.ts';
import { planNudges } from '../src/nudge/plan.ts';
import { DEFAULT_SETTINGS } from '../src/settings.ts';

const yes = { ...EMPTY_MEMORY, answer: 'yes' };
const plan = (yard, now, memory = yes, settings = DEFAULT_SETTINGS) =>
  planNudges({ yard, now, memory, settings });
const done = () => ['s1', 's2', 's3'].reduce((y, s) => walked(y, s, TODAY), lawn());

test('one picture file cannot be stored twice, which would lock the yard at the next start', () => {
  const y = lawn();
  const again = picture();
  const refused = (work) => assert.throws(work, (e) => e instanceof Refusal);
  refused(() => addView(y, { id: 'v9', name: 'Twice', picture: again, addedOn: TODAY }));
  refused(() => editView(y, 'back', { picture: again }));
  refused(() => savePart(y, part('p9', { photo: again })));
  assert.doesNotThrow(() => editView(y, 'front', { picture: again, name: 'Same view' }));
});

test('a station on which nothing comes up can be finished and its flags marked', () => {
  const none = walks.beginWalk(lawn(), 's1', 'front');
  assert.equal(walks.howToEnd(none), 'ask');
  const y = walks.finishWalk(none, TODAY, true);
  assert.equal(y.heads.filter((h) => h.trouble?.what === 'notup').length, 3);
  assert.equal(walks.howToEnd(walks.beginWalk(lawn(), 's2', 'front')), 'nothing');
  const one = walks.tap(walks.beginWalk(lawn(), 's2', 'front'), { u: 1, v: 1 }, null, 'n', TODAY);
  assert.equal(walks.howToEnd(one), 'finish');
});

test('a head that comes up again is no longer marked as not popping up; other problems stay', () => {
  let y = mark(lawn(), 'h1', { what: 'notup', since: '2027-03-01', note: '' });
  y = mark(y, 'h2', { what: 'leaking', since: '2027-03-01', note: '' });
  let s = walks.beginWalk(y, 's1', 'front');
  s = walks.tap(s, { u: 0, v: 0 }, 'h1', 'x', TODAY);
  s = walks.tap(s, { u: 0, v: 0 }, 'h2', 'x', TODAY);
  const after = walks.finishWalk(s, TODAY, false);
  assert.equal(after.heads[0].trouble, null);
  assert.equal(after.heads[1].trouble.what, 'leaking');
});

test('a second nudge never comes on a day that has had one, also when the hour is moved', () => {
  const y = setSeasonDate(done(), 'startup', TODAY);
  const memory = { ...yes, shownAt: momentOf(TODAY, 10) };
  assert.deepEqual(plan(y, momentOf(TODAY, 11), memory, { ...DEFAULT_SETTINGS, hour: 18 }), []);
});

test('nudge words fit a part on no picture and a view without a photo', () => {
  const now = momentOf(TODAY, 15);
  let y = savePart(done(), part('p9', { part: 'shutoff' }));
  y = mark(y, 'p9', { what: 'leaking', since: '2027-04-01', note: '' });
  for (let i = 0; i < LINES.trouble.length; i += 1) {
    const [n] = plan(y, now, { ...yes, lines: { trouble: i - 1 } });
    assert.doesNotMatch(`${n.title} ${n.body}`, /not on a picture|where you left/i);
  }
  y = addView(done(), { id: 'v9', name: 'Side', picture: null, addedOn: '2027-04-01' });
  for (let i = 0; i < LINES.bare.length; i += 1) {
    const [n] = plan(y, now, { ...yes, lines: { bare: i - 1 } });
    assert.doesNotMatch(`${n.title} ${n.body}`, /photo|picture|taken/i);
  }
});
