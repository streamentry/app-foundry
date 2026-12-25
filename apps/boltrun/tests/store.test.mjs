/** The app's real storage, file and notification code, over a pretend phone. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { breathe, clearFloor, floor, Platform, stand } from './shopfloor.mjs';
import { writeBackup } from '../src/core/backup.ts';
import { LIMITS } from '../src/core/check.ts';
import { addDays, dayOf } from '../src/core/days.ts';
import { FRESH } from '../src/core/memory.ts';
import { DEFAULT_SETTINGS } from '../src/core/settings.ts';
import { fabric, job, piece } from './shop.mjs';

stand();
const store = await import('../src/shop/store.ts');
const acts = await import('../src/shop/acts.ts');
const nudger = await import('../src/shop/nudger.ts');
const papers = await import('../src/shop/papers.ts');

const today = dayOf(Date.now());
const bodies = () =>
  floor.db
    .prepare('SELECT kind, id, body FROM entries ORDER BY kind, id')
    .all()
    .map((r) => ({ ...r }));
const reopen = () => {
  store.close();
  store.open();
  return store.now();
};

beforeEach(async () => {
  await breathe();
  clearFloor();
  Platform.OS = 'ios';
  store.close();
  store.open();
});

test('jobs, fabrics and settings are there after a restart', () => {
  assert.equal(store.now().phase, 'open');
  const mine = job();
  assert.equal(acts.keepJob(mine), true);
  assert.equal(acts.keepFabric(fabric({ name: 'Mohair' })), true);
  assert.equal(acts.changeSettings({ ruler: 'metric' }), true);
  const again = reopen();
  assert.deepEqual(again.jobs, [mine]);
  assert.equal(again.fabrics[0].fabric.name, 'Mohair');
  assert.equal(again.settings.ruler, 'metric');
});

test('a full phone: nothing changes on it or on screen, and the owner is told', () => {
  acts.keepJob(job());
  const [file, screen] = [bodies(), store.now()];
  floor.full = true;
  assert.equal(acts.keepJob(job({ name: 'Other' })), false);
  assert.deepEqual([bodies(), store.now()], [file, screen]);
  assert.equal(floor.said.length, 1);
});

test('what could not be read back is refused before it is written', () => {
  assert.equal(acts.keepJob(job({ pieces: [piece(10, 10, { qty: 0 })] })), false);
  assert.deepEqual(bodies(), []);
});

test('one damaged job keeps nobody from the others, is never overwritten, and can be sent out', async () => {
  acts.keepJob(job({ id: 'good' }));
  acts.keepJob(job({ id: 'bad' }));
  floor.db.exec(`UPDATE entries SET body = '{"id":"bad"' WHERE id = 'bad'`);
  const s = reopen();
  assert.deepEqual([s.phase, s.jobs.map((j) => j.id), s.unread.length], ['open', ['good'], 1]);
  acts.keepJob(job({ id: 'third' }));
  assert.equal(bodies().find((r) => r.id === 'bad').body, '{"id":"bad"');
  assert.equal(await papers.shareUnread(), true);
  assert.match(floor.shared[0].text, /\{\\"id\\":\\"bad\\"/);
  assert.equal(acts.forgetUnread(), true);
  assert.deepEqual([store.now().unread, bodies().some((r) => r.id === 'bad')], [[], false]);
});

test('a job stored under another id is not taken for the wrong one', () => {
  acts.keepJob(job({ id: 'a' }));
  floor.db.exec(`UPDATE entries SET id = 'b' WHERE id = 'a'`);
  assert.deepEqual([reopen().jobs, store.now().unread.length], [[], 1]);
});

test('storage that will not open, and storage from a newer version, are left alone', () => {
  acts.keepJob(job());
  floor.locked = true;
  assert.deepEqual([reopen().phase, store.now().trouble], ['stuck', 'storage']);
  assert.equal(acts.keepJob(job({ name: 'x' })), false);
  floor.locked = false;
  assert.equal(reopen().phase, 'open');
  floor.db.exec('PRAGMA user_version = 9');
  const file = bodies();
  assert.deepEqual([reopen().phase, store.now().trouble], ['stuck', 'newer']);
  assert.equal(acts.keepJob(job({ name: 'x' })), false);
  assert.deepEqual(bodies(), file);
});

test('unreadable settings: defaults on screen, no nudges, repaired by the next change', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(today, -9) }));
  await nudger.agree();
  await breathe();
  assert.ok(floor.pending.size > 0);
  floor.db.exec(`UPDATE entries SET body = '{}' WHERE id = 'settings'`);
  acts.changeSettings({});
  floor.db.exec(`UPDATE entries SET body = '{}' WHERE id = 'settings'`);
  assert.equal(reopen().settingsLost, true);
  nudger.replan();
  await breathe();
  assert.equal(floor.pending.size, 0);
  acts.changeSettings({ nudges: DEFAULT_SETTINGS.nudges });
  await breathe();
  assert.equal(store.now().settingsLost, false);
  assert.ok(floor.pending.size > 0);
});

test('the limit of jobs is said in words', () => {
  const many = Array.from({ length: LIMITS.jobs }, (_, i) => job({ id: `n${i}` }));
  store.write({ replace: { jobs: many, fabrics: [] } });
  assert.equal(acts.keepJob(job({ id: 'one-more' })), false);
  assert.equal(acts.keepJob(job({ id: 'n3', name: 'Changed' })), true, 'changing one is fine');
  assert.equal(floor.said.length, 1);
});

test('a copy of a job starts over as a draft', () => {
  acts.keepJob(job({ stage: 'cut', ordered: 18288, finished: true, name: 'x'.repeat(60) }));
  const id = acts.duplicate('j1');
  const copy = store.now().jobs.find((j) => j.id === id);
  assert.deepEqual([copy.stage, copy.ordered, copy.finished], ['draft', null, false]);
  assert.ok(copy.name.length <= 60);
  assert.notEqual(copy.pieces[0].id, store.now().jobs.find((j) => j.id === 'j1').pieces[0].id);
});

test('finishing a job counts once for the review request', () => {
  acts.keepJob(job());
  for (const stage of ['quoted', 'ordered', 'cut', 'draft', 'cut']) acts.setStage('j1', stage);
  assert.equal(floor.finished, 1);
});

test('nudges: none before a yes; a series after it; replaced, not stacked; gone when untrue', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(today, -9) }));
  await breathe();
  assert.equal(floor.pending.size, 0);
  assert.equal(await nudger.agree(), true);
  await breathe();
  assert.equal(floor.pending.size, 1);
  const count = floor.scheduled;
  nudger.replan();
  nudger.replan();
  await breathe();
  assert.equal(floor.scheduled, count, 'what is right is left alone');
  acts.changeSettings({ hour: 9 });
  await breathe();
  assert.equal([...floor.pending.values()][0].trigger.hour, 9);
  acts.setStage('j1', 'ordered');
  acts.setStage('j1', 'cut');
  await breathe();
  assert.equal(floor.pending.size, 0);
  assert.deepEqual(store.now().memory.waiting, []);
});

test('nudges: a no from the owner or the phone is a no, and touching a switch wakes them again', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(today, -9) }));
  nudger.refuse();
  await breathe();
  assert.deepEqual([store.now().memory.answer, floor.permission], ['no', 'undetermined']);
  floor.willAllow = false;
  assert.equal(await nudger.agree(), false);
  assert.equal(store.now().memory.answer, 'no');
  floor.willAllow = true;
  await nudger.agree();
  store.write({ memory: { ...store.now().memory, ignored: 9 } });
  nudger.replan();
  await breathe();
  assert.equal(floor.pending.size, 0);
  acts.changeSettings({ nudges: { ...DEFAULT_SETTINGS.nudges, cut: false } });
  await breathe();
  assert.equal(store.now().memory.ignored, 0);
  assert.equal(floor.pending.size, 1);
});

test('nudges: iOS gets a time on the wall, Android a moment', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(today, -9) }));
  await nudger.agree();
  await breathe();
  const { trigger } = [...floor.pending.values()][0];
  assert.deepEqual([trigger.type, trigger.repeats, trigger.minute], ['calendar', false, 0]);
  Platform.OS = 'android';
  acts.changeSettings({ hour: 10 });
  await breathe();
  assert.equal([...floor.pending.values()][0].trigger.type, 'date');
});

test('restore: everything or nothing, and only after it was read whole', async () => {
  acts.keepJob(job({ name: 'Mine' }));
  const theirs = { jobs: [job({ id: 'z', name: 'Theirs' })], fabrics: [] };
  floor.pick = { text: 'x', size: 99_000_000 };
  assert.equal((await papers.pickBackup()).why, 'too-big');
  floor.pick = { text: writeBackup(theirs, { ...DEFAULT_SETTINGS, currency: 'EUR' }, new Date()) };
  const read = await papers.pickBackup();
  assert.equal(store.now().jobs[0].name, 'Mine', 'reading alone changes nothing');
  floor.full = true;
  assert.equal(acts.restore(read), false);
  assert.equal(reopen().jobs[0].name, 'Mine');
  floor.full = false;
  assert.equal(acts.restore(read), true);
  const s = reopen();
  assert.deepEqual([s.jobs.map((j) => j.name), s.settings.currency], [['Theirs'], 'EUR']);
  assert.equal(await papers.pickBackup(), null, 'the picked copy is gone and nothing was picked');
});

test('papers: shared whole, swept afterwards, a failure is said and leaves nothing behind', async () => {
  assert.equal(await papers.shareCsv(job()), true);
  assert.match(floor.shared[0].name, /^boltrun-.*\.csv$/);
  assert.ok(floor.shared[0].text.startsWith('\uFEFFJob,'));
  assert.equal(await papers.sharePdf(job()), true);
  assert.match(floor.shared[1].name, /^boltrun-.*\.pdf$/);
  assert.equal(floor.files.size, 0);
  floor.shareBreaks = true;
  assert.equal(await papers.shareText(job()), false);
  assert.equal(await papers.sharePdf(job()), false);
  assert.equal(floor.files.size, 0);
  assert.equal(await papers.sharePdf(job({ pieces: [] })), false, 'nothing to print');
  floor.shareBreaks = false;
  Platform.OS = 'android';
  await papers.shareCsv(job());
  assert.equal(floor.files.size, 1, 'Android may still be reading it');
  floor.files.set('other-app.txt', '');
  papers.sweep();
  assert.deepEqual([...floor.files.keys()], ['other-app.txt']);
});

test('the day of the last backup is kept', async () => {
  assert.equal(store.now().backedUpOn, null);
  assert.equal(await papers.shareBackup(), true);
  assert.equal(reopen().backedUpOn, today);
  assert.deepEqual(store.now().memory, { ...FRESH, ...store.now().memory });
});
