import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOST_LETTERS, readBackup, writeBackup } from '../src/domain/backup.ts';
import { DEFAULT_HOUSE } from '../src/domain/house.ts';
import { finish, start } from '../src/domain/run.ts';
import { sampleRecital } from '../src/domain/sample.ts';
import { DEFAULT_SETTINGS, readSettings } from '../src/domain/settings.ts';
import { LIMITS } from '../src/domain/types.ts';
import { momentOf } from '../src/domain/days.ts';
import { DAY, HOUSE, act, pause, recital } from './kit.mjs';

const NOW = new Date('2027-05-01T10:00:00Z');
const ran = () => {
  const r = recital([act('a', { needs: ['stand'], level: 3 }), pause('i'), act('b')], {
    target: 960,
  });
  return finish(start(r, HOUSE, momentOf(DAY, 900)), momentOf(DAY, 904));
};
const file = (recitals, house = HOUSE) => writeBackup({ recitals, house }, DEFAULT_SETTINGS, NOW);
/** The backup with one thing changed somewhere inside. */
const spoilt = (change) => {
  const v = JSON.parse(file([ran()]));
  change(v);
  return readBackup(JSON.stringify(v));
};

test('there and back again, a run in progress included', () => {
  const back = readBackup(
    `\uFEFF${file([ran(), sampleRecital(DAY)], { ...HOUSE, setups: [...HOUSE.setups, ...DEFAULT_HOUSE.setups.filter((s) => s.id !== 'piano' && s.id !== 'violin' && s.id !== 'cello')] })}`,
  );
  assert.equal(back.ok, true, JSON.stringify(back));
  assert.deepEqual(back.book.recitals[0], ran());
  assert.deepEqual([back.settings, back.savedAt], [DEFAULT_SETTINGS, NOW.toISOString()]);
});

test('files that are something else', () => {
  assert.equal(readBackup('{').why, 'not-json');
  for (const text of ['null', '[]', '7', '{}', '{"app":"other","kind":"backup"}'])
    assert.equal(readBackup(text).why, 'not-ours', text);
  assert.equal(readBackup(' '.repeat(MOST_LETTERS + 1)).why, 'too-big');
  assert.equal(spoilt((v) => (v.version = 2)).why, 'newer');
  assert.equal(spoilt((v) => (v.version = 0)).why, 'shape');
  assert.equal(spoilt((v) => (v.savedAt = 'soon')).why, 'shape');
  assert.equal(spoilt((v) => (v.settings.clock = 'sundial')).why, 'settings');
});

const R = (v) => v.recitals[0];
const REFUSED = {
  'an act without an id': ['shape', (v) => delete R(v).items[0].id],
  'two acts with one id': ['duplicate', (v) => (R(v).items[2].id = 'a')],
  'two recitals with one id': ['duplicate', (v) => v.recitals.push(R(v))],
  'a setup nobody knows': ['reference', (v) => (R(v).items[0].setupId = 'tuba')],
  'a pair of unknown setups': ['reference', (v) => (v.house.pairs[0].a = 'tuba')],
  'a pair with itself': ['reference', (v) => (v.house.pairs[0].a = 'violin')],
  'a pair twice': ['duplicate', (v) => v.house.pairs.push({ a: 'violin', b: 'piano', seconds: 5 })],
  'a length in words': ['shape', (v) => (R(v).items[0].seconds = '180')],
  'a length below nothing': ['range', (v) => (R(v).items[0].seconds = -5)],
  'half a second': ['range', (v) => (R(v).items[0].seconds = 1.5)],
  'an endless act': ['range', (v) => (R(v).items[0].seconds = LIMITS.actSeconds + 1)],
  'a day that is not there': ['shape', (v) => (R(v).date = '2027-02-30')],
  'a start after midnight': ['range', (v) => (R(v).start = 1440)],
  'a level of thirteen': ['range', (v) => (R(v).items[0].level = 13)],
  'a need nobody knows': ['shape', (v) => (R(v).items[0].needs = ['harp'])],
  'a kind nobody knows': ['shape', (v) => (R(v).items[1].kind = 'speech')],
  'performers as text': ['shape', (v) => (R(v).items[0].performers = 'Ada')],
  'a name without end': ['range', (v) => (R(v).items[0].performers = ['x'.repeat(61)])],
  'a line break in a name': ['shape', (v) => (R(v).items[0].performers = ['a\nb'])],
  'something extra': ['shape', (v) => (R(v).items[0].birthday = '2015-01-01')],
  'no setups at all': ['shape', (v) => ((v.house.setups = []), (v.recitals = []))],
  'a mark for another act': ['reference', (v) => (R(v).run.marks[0].itemId = 'b')],
  'a mark that ends before it begins': ['range', (v) => (R(v).run.marks[0].to -= 9e8)],
  'more marks than acts': [
    'reference',
    (v) => R(v).run.marks.push(...Array(3).fill({ itemId: 'i', from: null, to: null })),
  ],
  'a plan with a stranger': ['reference', (v) => (R(v).run.plan[0].itemId = 'z')],
  'too many acts': [
    'too-many',
    (v) =>
      (R(v).items = Array.from({ length: 121 }, (_, i) => ({ ...R(v).items[0], id: `n${i}` }))),
  ],
};
for (const [name, [why, change]] of Object.entries(REFUSED))
  test(`refused: ${name}`, () => {
    const back = spoilt(change);
    assert.deepEqual([back.ok, back.why], [false, why]);
  });

test('two acts still open at once are refused', () => {
  const back = spoilt((v) => {
    const { marks } = R(v).run;
    marks[0].to = null;
    marks.push({ itemId: 'i', from: marks[0].from, to: null });
  });
  assert.equal(back.ok, false);
});

test('settings are right in every part or not at all', () => {
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(DEFAULT_SETTINGS))), DEFAULT_SETTINGS);
  for (const v of [
    null,
    {},
    { ...DEFAULT_SETTINGS, hour: 8 },
    { ...DEFAULT_SETTINGS, hour: 20 },
    { ...DEFAULT_SETTINGS, nudges: { lengths: 'yes' } },
  ])
    assert.equal(readSettings(v), null);
});
