/** Review findings that only show with the state and service code running over the pretend phone. */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { mend, phone, Platform } from './support/phone.mjs';
import { readBackup, writeBackup } from '../src/domain/backup.ts';
import { addDays, dayOf } from '../src/domain/days.ts';
import { NO_MEMORY } from '../src/domain/nudgeMemory.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { hold, saveProject, saveYarn } from '../src/domain/stash.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import { must, stash1, yarn } from './kit.mjs';

register('./support/swap.mjs', import.meta.url);
const keep = await import('../src/state/keep.ts');
const act = await import('../src/state/act.ts');
const nudger = await import('../src/services/nudger.ts');

const today = dayOf(new Date());
const quiet = async () => {
  for (let i = 0; i < 40; i += 1) await new Promise((r) => setImmediate(r));
};
/** Yarn held for a project that nobody touched for two months. */
const forgotten = () => {
  const s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  return saveProject(s, { ...s.projects[0], touchedOn: addDays(today, -60) });
};

beforeEach(async () => {
  await quiet();
  mend();
  Platform.OS = 'ios';
  keep.open();
  phone.db.exec('DELETE FROM versions; DELETE FROM extras; DELETE FROM sqlite_sequence');
  keep.open();
  assert.deepEqual([keep.current().stash, keep.current().memory], [EMPTY_STASH, NO_MEMORY]);
});

test('9: the sample is known by its rows, so real yarn added to it survives clearing', () => {
  assert.equal(act.loadSample(), true);
  assert.equal(keep.current().sample, true);
  act.change((s) => saveYarn(s, yarn('mine')));
  assert.equal(act.clearSample(), true);
  assert.deepEqual(
    [keep.current().stash.yarns.map((y) => y.id), keep.current().sample],
    [['mine'], false],
  );
});

test('9: restoring a backup says truthfully whether made-up yarn is in it', () => {
  const file = (s) => readBackup(writeBackup(s, DEFAULT_SETTINGS, new Date()));
  act.takeBackup(file(sampleStash(today)));
  assert.equal(keep.current().sample, true);
  act.takeBackup(file(stash1()));
  assert.equal(keep.current().sample, false);
});

test('9: with the sample on the shelf, only real projects are nudged about', async () => {
  const old = sampleStash(addDays(today, -200));
  keep.save({ stash: old });
  await nudger.acceptNudges();
  await quiet();
  assert.equal(phone.waiting.length, 0);
  const mine = forgotten();
  keep.save({
    stash: Object.fromEntries(Object.keys(old).map((k) => [k, [...old[k], ...mine[k]]])),
  });
  nudger.planAgain();
  await quiet();
  assert.equal(phone.waiting[0]?.content.data.subject, 'cardi');
});

test('14: iOS gets a calendar time, so the hour is the one on the wall wherever the phone is', async () => {
  keep.save({ stash: forgotten(), settings: { ...DEFAULT_SETTINGS, nudgeHour: 9 } });
  await nudger.acceptNudges();
  await quiet();
  const { trigger } = phone.waiting[0];
  const [year, month, day] = keep.current().memory.waiting.day.split('-').map(Number);
  assert.deepEqual(trigger, {
    type: 'calendar',
    repeats: false,
    year,
    month,
    day,
    hour: 9,
    minute: 0,
  });
  Platform.OS = 'android';
  act.changeSettings({ nudgeHour: 10 });
  await quiet();
  assert.deepEqual([phone.waiting[0].trigger.type, phone.waiting.length], ['date', 1]);
});

test('15: after settings were lost, no nudge until they are saved again', async () => {
  keep.save({ stash: forgotten(), settings: DEFAULT_SETTINGS });
  await nudger.acceptNudges();
  await quiet();
  assert.equal(phone.waiting.length, 1);
  phone.db.exec("UPDATE extras SET body = '{}' WHERE name = 'settings'");
  keep.open();
  assert.equal(keep.current().settingsLost, true);
  nudger.planAgain();
  await quiet();
  assert.equal(phone.waiting.length, 0);
  act.changeSettings({});
  await quiet();
  assert.equal(phone.waiting.length, 1);
});

test('a nudge that is still right is left alone', async () => {
  keep.save({ stash: forgotten() });
  await nudger.acceptNudges();
  await quiet();
  const scheduled = phone.scheduledTimes;
  nudger.planAgain();
  nudger.planAgain();
  await quiet();
  assert.deepEqual([phone.waiting.length, phone.scheduledTimes], [1, scheduled]);
});

test('the day of the last backup is remembered, and comes with a restore', () => {
  assert.equal(keep.current().copiedOn, null);
  assert.equal(act.noteCopied(), true);
  keep.open();
  assert.equal(keep.current().copiedOn, today);
  act.takeBackup(
    readBackup(writeBackup(stash1(), DEFAULT_SETTINGS, new Date('2026-05-06T12:00:00Z'))),
  );
  assert.equal(keep.current().copiedOn, '2026-05-06');
});

test('an earlier version is described before it is chosen', () => {
  keep.save({ stash: stash1() });
  keep.save({ stash: EMPTY_STASH });
  phone.db.exec("UPDATE versions SET body = 'x' WHERE id = 2");
  keep.open();
  assert.deepEqual(keep.current().earlier, { id: 1, yarns: 1, projects: 1 });
  assert.equal(keep.openEarlier(), true);
});
