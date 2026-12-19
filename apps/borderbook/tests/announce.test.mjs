import test from 'node:test';
import assert from 'node:assert/strict';
import { tripSavedMessage } from '../src/domain/announce.ts';
import { summarizeRules } from '../src/domain/index.ts';
import { TODAY, rule, trip } from './fixtures.mjs';

/** Summaries for named rules with the given used-day counts, all with a 100-day limit. */
function summaries(usedByName) {
  return Object.entries(usedByName).map(([name, used]) => ({
    rule: rule({ id: `id-${name}`, name, limitDays: 100 }),
    used,
    left: 100 - used,
    state: 'WITHIN',
    window: { start: '2026-01-01', end: TODAY },
  }));
}

/** Same rules, `after` counts. Rules absent from `before` are new. */
const bump = (before, changes) => before.map((s) => (s.rule.name in changes
  ? { ...s, used: changes[s.rule.name], left: 100 - changes[s.rule.name] }
  : s));

test('a planned trip gets the fixed planned line', () => {
  const before = summaries({ A: 10 });
  assert.equal(tripSavedMessage(before, bump(before, { A: 20 }), true), 'Planned trip saved. Day counts unchanged.');
});

test('no changed rules gives the unchanged line', () => {
  const before = summaries({ A: 10, B: 4 });
  assert.equal(tripSavedMessage(before, before, false), 'Trip saved. Day counts unchanged.');
});

test('one changed rule that is over its limit names it with the over-by count', () => {
  const before = summaries({ A: 97, B: 4 });
  const after = bump(before, { A: 103 });
  assert.equal(tripSavedMessage(before, after, false), 'Trip saved. A: over by 3.');
});

test('four changed rules name the first three and count the rest as one rule', () => {
  const before = summaries({ A: 1, B: 2, C: 3, D: 4 });
  const after = bump(before, { A: 5, B: 6, C: 7, D: 8 });
  assert.equal(
    tripSavedMessage(before, after, false),
    'Trip saved. A: 95 left. B: 94 left. C: 93 left. 1 more rule changed.',
  );
});

test('five changed rules count the remaining two', () => {
  const before = summaries({ A: 1, B: 2, C: 3, D: 4, E: 5 });
  const after = bump(before, { A: 6, B: 7, C: 8, D: 9, E: 10 });
  assert.match(tripSavedMessage(before, after, false), / 2 more rules changed\.$/);
});

test('a rule that is new in after counts as changed', () => {
  const before = summaries({ A: 10 });
  const after = [...before, ...summaries({ New: 3 })];
  assert.equal(tripSavedMessage(before, after, false), 'Trip saved. New: 97 left.');
});

test('only rules whose used days moved are named, in after order', () => {
  const before = summaries({ A: 10, B: 20, C: 30 });
  const after = bump(before, { C: 31 });
  assert.equal(tripSavedMessage(before, after, false), 'Trip saved. C: 69 left.');
});

test('summaries from summarizeRules feed the same message', () => {
  const rules = [rule({ id: 'r1', name: 'Rule A', places: ['FR'], limitDays: 90, window: { type: 'ROLLING', days: 365 } })];
  const before = summarizeRules(rules, [trip('FR', '2026-01-01', '2026-01-05')], TODAY, 14);
  const after = summarizeRules(rules, [trip('FR', '2026-01-01', '2026-01-05'), trip('FR', '2026-02-01', '2026-02-03')], TODAY, 14);
  assert.equal(tripSavedMessage(before, after, false), 'Trip saved. Rule A: 82 left.');
});
