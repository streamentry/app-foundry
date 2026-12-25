import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_HOUSE,
  addSetup,
  mendHouse,
  removeSetup,
  renameSetup,
  setPair,
  setupUses,
} from '../src/domain/house.ts';
import { readHouse, readRecital } from '../src/domain/read.ts';
import { hasOwn, sampleRecital } from '../src/domain/sample.ts';
import { pairSeconds } from '../src/domain/timeline.ts';
import { suggest } from '../src/domain/arrange.ts';
import { runChecks } from '../src/domain/checks.ts';
import { DAY, HOUSE, act, frozen, recital } from './kit.mjs';

test('the starting table is sound', () => {
  assert.equal(readHouse(structuredClone(DEFAULT_HOUSE)).ok, true);
  assert.ok(DEFAULT_HOUSE.setups.length >= 6);
});

test('a pair is set once, whichever way round, and can go back to the usual time', () => {
  const h = setPair(frozen(structuredClone(HOUSE)), 'violin', 'piano', 45);
  assert.equal(pairSeconds(h, 'piano', 'violin'), 45);
  assert.equal(h.pairs.length, 2);
  assert.equal(setPair(h, 'cello', 'violin', 10).pairs.length, 3);
  assert.equal(pairSeconds(setPair(h, 'piano', 'violin', null), 'piano', 'violin'), 90);
  assert.equal(setPair(h, 'piano', 'piano', 5), h);
});

test('setups: new ones get a name of their own, used ones stay', () => {
  const added = addSetup(HOUSE, 'n', ' Harp ');
  assert.deepEqual(added.setups.at(-1), { id: 'n', name: 'Harp', gel: 3 });
  assert.equal(addSetup(HOUSE, 'n', 'piano'), null, 'there is one');
  assert.equal(addSetup(HOUSE, 'n', '  '), null);
  assert.equal(renameSetup(HOUSE, 'piano', 'Grand').setups[0].name, 'Grand');
  assert.equal(renameSetup(HOUSE, 'piano', 'Cello + piano'), null);
  const used = [recital([act('a', { setupId: 'cello' })])];
  assert.equal(setupUses(used, 'cello'), 1);
  assert.equal(removeSetup(HOUSE, used, 'cello'), null);
  const less = removeSetup(HOUSE, [], 'cello');
  assert.deepEqual([less.setups.length, less.pairs.length], [2, 1], 'its pairs go with it');
  assert.equal(
    removeSetup({ ...HOUSE, setups: [HOUSE.setups[0]], pairs: [] }, [], 'piano'),
    null,
    'one has to stay',
  );
});

test('a lost table is mended from the recitals, so that none is lost with it', () => {
  const v = recital([act('a', { setupId: 'harp-id' })]);
  const mended = mendHouse(DEFAULT_HOUSE, [v]);
  assert.equal(readRecital(v, mended).ok, true);
  assert.equal(readHouse(mended).ok, true);
  assert.equal(mendHouse(DEFAULT_HOUSE, []), DEFAULT_HOUSE);
});

test('the sample: made-up names only, sound, and with something to discover', () => {
  const s = sampleRecital(DAY);
  assert.equal(readRecital(s, DEFAULT_HOUSE).ok, true);
  assert.equal(s.sample, true);
  for (const i of s.items)
    if (i.kind === 'act') for (const n of i.performers) assert.match(n, / Sample$/);
  assert.ok(suggest(s.items, DEFAULT_HOUSE).saved >= 60);
  const kinds = runChecks(s, DEFAULT_HOUSE).map((c) => c.kind);
  assert.ok(kinds.includes('target') && kinds.includes('length'), kinds.join());
  assert.equal(hasOwn([s]), false);
  assert.equal(hasOwn([s, recital([])]), true);
});
