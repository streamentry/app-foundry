import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_SETTINGS,
  createSettingsFile,
  parseSettings,
  systemForTag,
} from '../src/core/settings.ts';

test('quilters who read English start in inches, others in centimetres', () => {
  assert.deepEqual(['en-US', 'en-AU', 'de-DE', 'ja-JP', ''].map(systemForTag), [
    'in',
    'in',
    'cm',
    'cm',
    'in',
  ]);
});

test('settings round trip', () => {
  const s = {
    ...DEFAULT_SETTINGS,
    system: 'cm',
    nudges: { cut: true, shop: false, hour: 17 },
    nudgeAsked: true,
    visits: [1000, 200000000],
    log: {
      ignored: 1,
      history: [{ kind: 'cut', line: 2, at: 5, planId: 'p' }],
      planned: [{ kind: 'shop', line: 0, at: 9, planId: 'q' }],
    },
  };
  assert.deepEqual(parseSettings(JSON.stringify(s)), s);
});

test('settings that could not be read are never written over', () => {
  const mine = JSON.stringify({ ...DEFAULT_SETTINGS, system: 'cm' });
  let disk = mine;
  let broken = true;
  const file = createSettingsFile({
    get: () => {
      if (broken) throw new Error('busy');
      return disk;
    },
    set: (v) => {
      disk = v;
    },
  });
  assert.deepEqual(file.read(), { settings: DEFAULT_SETTINGS, readable: false });
  assert.equal(file.write({ ...DEFAULT_SETTINGS, nudgeAsked: true }), false);
  assert.equal(disk, mine);
  // Once they can be read, they are the real ones and can be changed.
  broken = false;
  assert.equal(file.write(DEFAULT_SETTINGS), false, 'not before reading again');
  assert.equal(file.read().settings.system, 'cm');
  assert.equal(file.write(DEFAULT_SETTINGS), true);
  assert.equal(JSON.parse(disk).system, null);
});

test('a bad part falls back on its own; reminders fall back to off', () => {
  for (const raw of [null, '', '{', '[]', 'null', '5'])
    assert.deepEqual(parseSettings(raw), DEFAULT_SETTINGS);
  const s = parseSettings(
    JSON.stringify({
      system: 'ell',
      nudges: { cut: 'yes', shop: true, hour: 99 },
      nudgeAsked: true,
      visits: ['x', -1],
      log: { ignored: -1, history: [{ kind: 'x' }], planned: 3 },
    }),
  );
  assert.deepEqual(s, {
    system: null,
    nudges: { cut: false, shop: true, hour: null },
    nudgeAsked: true,
    visits: [],
    log: { ignored: 0, history: [], planned: [] },
  });
});
