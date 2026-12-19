import test from 'node:test';
import assert from 'node:assert/strict';
import { BACKUP_VERSION, MAX_BACKUP_BYTES, makeBackup, parseBackup } from '../src/backup.ts';
import { makePlant } from '../src/domain.ts';

const TODAY = '2026-12-14';
const plant = (id, over = {}) => makePlant(id, { name: `Plant ${id}`, spot: 'kitchen', intervalDays: 7, lastWatered: '2026-12-10', ...over }, TODAY);
const valid = [plant('a'), plant('b', { spot: 'bath', intervalDays: 3 })];
const wrap = (obj) => JSON.stringify(obj);

test('a backup round-trips through JSON back to the same plants', () => {
  const backup = makeBackup(valid, new Date('2026-12-14T08:00:00.000Z'));
  assert.equal(backup.app, 'leafcue');
  assert.equal(backup.version, BACKUP_VERSION);
  assert.equal(backup.exportedAt, '2026-12-14T08:00:00.000Z');
  assert.deepEqual(parseBackup(JSON.stringify(backup, null, 2)), valid);
});

test('an empty backup is valid and restores no plants', () => {
  assert.deepEqual(parseBackup(wrap(makeBackup([], new Date()))), []);
});

test('rejects text that is not a Leafcue backup', () => {
  for (const text of ['not json', '{"app":"other","version":1,"plants":[]}', '[]', 'null', wrap({ app: 'leafcue', version: 1 })]) {
    assert.throws(() => parseBackup(text), (e) => e instanceof RangeError && e.message === 'That file is not a Leafcue backup.');
  }
});

test('rejects a backup from a newer app version', () => {
  assert.throws(
    () => parseBackup(wrap({ app: 'leafcue', version: 2, plants: [] })),
    (e) => e instanceof RangeError && e.message === 'This backup was made by a newer Leafcue. Update the app first.',
  );
});

test('rejects a plants field that is not an array', () => {
  assert.throws(() => parseBackup(wrap({ app: 'leafcue', version: 1, plants: {} })), RangeError);
});

test('one invalid plant rejects the whole backup', () => {
  const bad = { ...valid[0], name: '' };
  assert.throws(
    () => parseBackup(wrap({ app: 'leafcue', version: 1, plants: [...valid, bad] })),
    (e) => e instanceof RangeError && e.message === 'Some plants in this backup are damaged, so nothing was restored.',
  );
});

test('duplicate ids reject the whole backup', () => {
  assert.throws(
    () => parseBackup(wrap({ app: 'leafcue', version: 1, plants: [valid[0], { ...valid[1], id: valid[0].id }] })),
    (e) => e instanceof RangeError && e.message === 'Some plants in this backup are damaged, so nothing was restored.',
  );
});

test('more than 200 plants are rejected', () => {
  const many = Array.from({ length: 201 }, (_, i) => plant(`p${i}`));
  assert.throws(
    () => parseBackup(wrap({ app: 'leafcue', version: 1, plants: many })),
    (e) => e instanceof RangeError && e.message === 'A backup can hold up to 200 plants.',
  );
});

test('text over the size limit is rejected before parsing', () => {
  const huge = ' '.repeat(MAX_BACKUP_BYTES + 1);
  assert.throws(
    () => parseBackup(huge),
    (e) => e instanceof RangeError && e.message === 'That file is too large to be a Leafcue backup.',
  );
});
