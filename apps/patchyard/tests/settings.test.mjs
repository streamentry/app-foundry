import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS, parseSettings, systemForTag } from '../src/core/settings.ts';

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
    log: {
      ignored: 1,
      history: [{ kind: 'cut', line: 2, at: 5, planId: 'p' }],
      planned: [{ kind: 'shop', line: 0, at: 9, planId: 'q' }],
    },
  };
  assert.deepEqual(parseSettings(JSON.stringify(s)), s);
});

test('a bad part falls back on its own; reminders fall back to off', () => {
  for (const raw of [null, '', '{', '[]', 'null', '5'])
    assert.deepEqual(parseSettings(raw), DEFAULT_SETTINGS);
  const s = parseSettings(
    JSON.stringify({
      system: 'ell',
      nudges: { cut: 'yes', shop: true, hour: 99 },
      nudgeAsked: true,
      log: { ignored: -1, history: [{ kind: 'x' }], planned: 3 },
    }),
  );
  assert.deepEqual(s, {
    system: null,
    nudges: { cut: false, shop: true, hour: 10 },
    nudgeAsked: true,
    log: { ignored: 0, history: [], planned: [] },
  });
});
