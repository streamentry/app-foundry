/** Backups: what goes out comes back, and nothing half right gets in. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOST_BYTES, readBackup, writeBackup } from '../src/domain/backup.ts';
import { checkStash, LIMITS } from '../src/domain/check.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { hold, knitUp } from '../src/domain/stash.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import { lot, must, stash1, TODAY } from './kit.mjs';

const NOW = new Date('2026-12-24T10:00:00Z');
const settings = {
  unit: 'yards',
  nudges: { short: true, held: false, oddment: true },
  nudgeHour: 9,
};

function busy() {
  let s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  s = must(knitUp(s, 'h', 25));
  return {
    ...s,
    yarns: [
      { ...s.yarns[0], shade: 'moss', note: 'a "note",\nwith é and 羊毛', metresPerSkein: 201.2 },
    ],
  };
}
const file = (over = {}, stash = busy()) =>
  JSON.stringify({ ...JSON.parse(writeBackup(stash, settings, NOW)), ...over });

test('round trip: the whole stash and the settings come back the same', () => {
  for (const s of [busy(), EMPTY_STASH, sampleStash(TODAY)]) {
    const back = readBackup(writeBackup(s, settings, NOW));
    assert.equal(back.ok, true);
    assert.deepEqual(back.stash, JSON.parse(JSON.stringify(s)));
    assert.deepEqual(back.settings, settings);
    assert.equal(back.savedAt, NOW.toISOString());
  }
  assert.equal(readBackup(`\uFEFF${file()}`).ok, true, 'a byte order mark does no harm');
});

test('files that are not a Skeinlot backup', () => {
  assert.equal(readBackup('').why, 'not-json');
  assert.equal(readBackup(file().slice(0, -20)).why, 'not-json');
  assert.equal(readBackup('null').why, 'not-ours');
  assert.equal(readBackup('[]').why, 'not-ours');
  assert.equal(readBackup(file({ app: 'crateback' })).why, 'not-ours');
  assert.equal(readBackup(file({ kind: 'unreadable' })).why, 'not-ours');
  assert.equal(readBackup(file({ version: 2 })).why, 'newer');
  assert.equal(readBackup(file({ version: '1' })).why, 'shape');
  assert.equal(readBackup(file({ savedAt: 'yesterday' })).why, 'shape');
  assert.equal(readBackup(file({ settings: { unit: 'miles' } })).why, 'settings');
  assert.equal(readBackup(file({ settings: { ...settings, nudgeHour: 23 } })).why, 'settings');
  assert.equal(readBackup('x'.repeat(MOST_BYTES + 1)).why, 'too-big');
});

/** One thing wrong with an otherwise good stash. */
const SPOILS = {
  'a missing collection': ['shape', (s) => ({ ...s, holds: undefined })],
  'a collection that is an object': ['shape', (s) => ({ ...s, lots: {} })],
  'a row that is not an object': ['shape', (s) => ({ ...s, lots: [...s.lots, 7] })],
  'an amount with a fraction': [
    'amount',
    (s) => ({ ...s, lots: [{ ...s.lots[0], onHand: 1.5 }, ...s.lots.slice(1)] }),
  ],
  'an amount as text': [
    'amount',
    (s) => ({ ...s, lots: [{ ...s.lots[0], onHand: '40' }, ...s.lots.slice(1)] }),
  ],
  'a negative amount': [
    'amount',
    (s) => ({ ...s, lots: [{ ...s.lots[0], onHand: -10 }, ...s.lots.slice(1)] }),
  ],
  'a need of nothing': ['amount', (s) => ({ ...s, needs: [{ ...s.needs[0], amount: 0 }] })],
  'a hold of nothing': ['amount', (s) => ({ ...s, holds: [{ ...s.holds[0], amount: 0 }] })],
  'a skein of no length': [
    'amount',
    (s) => ({ ...s, yarns: [{ ...s.yarns[0], metresPerSkein: 0 }] }),
  ],
  'two yarns with one id': ['duplicate', (s) => ({ ...s, yarns: [...s.yarns, s.yarns[0]] })],
  'two lots with one label': [
    'duplicate',
    (s) => ({ ...s, lots: [...s.lots, lot('A2', 'merino', ' 4471 ', 10)] }),
  ],
  'two holds of one lot for one need': [
    'duplicate',
    (s) => ({ ...s, holds: [s.holds[0], { ...s.holds[0], id: 'h2', amount: 1 }] }),
  ],
  'a lot of an unknown yarn': [
    'orphan',
    (s) => ({ ...s, lots: [...s.lots, lot('Q', 'ghost', '1', 10)] }),
  ],
  'a need of an unknown project': [
    'orphan',
    (s) => ({ ...s, needs: [{ ...s.needs[0], projectId: 'ghost' }] }),
  ],
  'a hold on an unknown lot': [
    'orphan',
    (s) => ({ ...s, holds: [{ ...s.holds[0], lotId: 'ghost' }] }),
  ],
  'a need knitted from an unknown lot': [
    'orphan',
    (s) => ({ ...s, needs: [{ ...s.needs[0], lotUsedId: 'ghost' }] }),
  ],
  'more held than is there': [
    'over-held',
    (s) => ({ ...s, holds: [{ ...s.holds[0], amount: 46 }] }),
  ],
  'a hold for a finished project': [
    'mixed-up',
    (s) => ({ ...s, projects: [{ ...s.projects[0], status: 'done' }] }),
  ],
  'a one-lot need holding a second lot': [
    'mixed-up',
    (s) => ({ ...s, holds: [...s.holds, { id: 'x', needId: 'n1', lotId: 'A', amount: 10 }] }),
  ],
  'a begun lot with nothing knitted': [
    'mixed-up',
    (s) => ({ ...s, needs: [{ ...s.needs[0], used: 0 }] }),
  ],
  'an unknown status': [
    'shape',
    (s) => ({ ...s, projects: [{ ...s.projects[0], status: 'frogged' }] }),
  ],
  'a day that does not exist': [
    'shape',
    (s) => ({ ...s, projects: [{ ...s.projects[0], touchedOn: '2026-02-30' }] }),
  ],
  'an unknown shade': ['shape', (s) => ({ ...s, yarns: [{ ...s.yarns[0], shade: 'puce' }] })],
  'a yarn without a name': ['text', (s) => ({ ...s, yarns: [{ ...s.yarns[0], name: '  ' }] })],
  'a note that is far too long': [
    'text',
    (s) => ({ ...s, yarns: [{ ...s.yarns[0], note: 'x'.repeat(LIMITS.note + 1) }] }),
  ],
  'more yarns than the app can hold': [
    'too-many',
    (s) => ({ ...s, yarns: Array.from({ length: LIMITS.yarns + 1 }, () => s.yarns[0]) }),
  ],
};
for (const [what, [why, spoil]] of Object.entries(SPOILS)) {
  test(`refused: ${what}`, () => {
    const spoiled = spoil(busy());
    assert.deepEqual(checkStash(spoiled), { ok: false, why });
    assert.equal(readBackup(file({ stash: spoiled })).why, why);
  });
}

test('several holds on one lot are added up', () => {
  const s = busy(); // lot C: 4.5 on hand, 3.5 held
  const more = {
    ...s,
    projects: [...s.projects, { ...s.projects[0], id: 'p2' }],
    needs: [...s.needs, { ...s.needs[0], id: 'n2', projectId: 'p2', used: 0, lotUsedId: null }],
  };
  const with2 = (amount) => ({
    ...more,
    holds: [...s.holds, { id: 'x', needId: 'n2', lotId: 'C', amount }],
  });
  assert.equal(checkStash(with2(10)).ok, true);
  assert.equal(checkStash(with2(11)).why, 'over-held');
});

test('unknown fields are left behind', () => {
  const s = busy();
  const back = checkStash({ ...s, yarns: [{ ...s.yarns[0], price: 12 }], extra: 1 });
  assert.deepEqual(back.stash, s);
});

test('the usual settings are valid settings', () => {
  assert.equal(readBackup(writeBackup(EMPTY_STASH, DEFAULT_SETTINGS, NOW)).ok, true);
});
