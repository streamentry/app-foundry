/** The real state and service code over a pretend phone: what is kept, what is refused, what is recovered. */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { mend, phone, Platform, wipe } from './support/phone.mjs';
import { writeBackup } from '../src/domain/backup.ts';
import { addDays, dayOf } from '../src/domain/days.ts';
import { NO_MEMORY } from '../src/domain/nudgeMemory.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { hold, release, saveNeed, saveProject, saveYarn } from '../src/domain/stash.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import { must, need, stash1, yarn } from './kit.mjs';

register('./support/swap.mjs', import.meta.url);
const shared = await import('../src/state/keep.ts');
const act = await import('../src/state/act.ts');
const nudger = await import('../src/services/nudger.ts');
const copies = await import('../src/services/copies.ts');

let starts = 0;
/** The state module as after a cold start, over whatever is on the phone. */
async function start() {
  starts += 1;
  const app = await import(`../src/state/keep.ts?${starts}`);
  app.open();
  return app;
}
const rows = () =>
  phone.db
    .prepare('SELECT id, body, spoiled FROM versions ORDER BY id')
    .all()
    .map((r) => ({ ...r }));
const quiet = async () => {
  for (let i = 0; i < 40; i += 1) await new Promise((r) => setImmediate(r));
};
const today = dayOf(new Date());

beforeEach(async () => {
  await quiet();
  mend();
  Platform.OS = 'ios';
});

/** For tests on one running app. */
function running(stash = stash1()) {
  if (shared.current().phase !== 'ready') shared.open();
  assert.equal(shared.save({ stash, settings: DEFAULT_SETTINGS, memory: NO_MEMORY }), 'saved');
}

test('stash and settings are there after a restart', async () => {
  wipe();
  let app = await start();
  assert.deepEqual([app.current().phase, app.current().stash], ['ready', EMPTY_STASH]);
  assert.equal(
    app.save({ stash: stash1(), settings: { ...DEFAULT_SETTINGS, unit: 'yards' } }),
    'saved',
  );
  app = await start();
  assert.deepEqual(app.current().stash, stash1());
  assert.equal(app.current().settings.unit, 'yards');
});

test('only the last five versions are kept', async () => {
  wipe();
  const app = await start();
  for (let i = 0; i < 9; i += 1) app.save({ stash: saveYarn(EMPTY_STASH, yarn(`y${i}`)) });
  assert.equal(rows().length, 5);
  assert.match(rows().at(-1).body, /Yarn y8/);
});

test('a write that fails half way changes neither the phone nor the screen', async () => {
  wipe();
  const app = await start();
  app.save({ stash: stash1() });
  const [file, screen] = [rows(), app.current()];
  phone.writes = 1; // the new version goes in, dropping old ones fails
  assert.equal(
    app.save({ stash: EMPTY_STASH, settings: { ...DEFAULT_SETTINGS, unit: 'yards' } }),
    'full',
  );
  assert.equal(phone.writes, 0);
  assert.deepEqual(rows(), file);
  assert.equal(app.current(), screen);
});

test('what could not be read back is never written', async () => {
  wipe();
  const app = await start();
  app.save({ stash: stash1() });
  const file = rows();
  assert.equal(app.save({ stash: saveYarn(stash1(), yarn('x', { name: ' ' })) }), 'too-much');
  assert.deepEqual(rows(), file);
});

test('a damaged newest version: nothing is written, a copy can be taken, the earlier one can be used', async () => {
  wipe();
  let app = await start();
  app.save({ stash: stash1() });
  app.save({ stash: saveYarn(stash1(), yarn('late')) });
  phone.db.exec('UPDATE versions SET body = \'{"format":1,\' WHERE id = 2');
  const file = rows();
  app = await start();
  assert.deepEqual(
    [app.current().phase, app.current().trouble, app.current().earlier],
    ['stuck', 'damaged', { id: 1, yarns: 1, projects: 1 }],
  );
  assert.equal(app.save({ stash: EMPTY_STASH }), 'full');
  assert.deepEqual(rows(), file);
  assert.deepEqual(JSON.parse(app.damagedText()).versions, ['{"format":1,']);
  assert.equal(app.openEarlier(), true);
  assert.deepEqual(app.current().stash, stash1());
  assert.equal(app.current().spoiled, true);
  assert.deepEqual(
    rows().map((r) => [r.id, r.body === file[r.id - 1].body, r.spoiled]),
    [
      [1, true, 0],
      [2, true, 1],
    ],
  );
  for (let i = 0; i < 8; i += 1) app.save({ stash: saveYarn(stash1(), yarn(`y${i}`)) });
  assert.equal(rows().find((r) => r.id === 2).body, '{"format":1,', 'it outlives later changes');
  app = await start();
  assert.deepEqual([app.current().phase, app.current().stash.yarns.length], ['ready', 2]);
});

test('starting fresh keeps every damaged version', async () => {
  wipe();
  let app = await start();
  app.save({ stash: stash1(), settings: { ...DEFAULT_SETTINGS, unit: 'yards' } });
  phone.db.exec("UPDATE versions SET body = 'x'");
  app = await start();
  assert.equal(app.current().earlier, null);
  assert.equal(app.openEarlier(), false);
  assert.equal(app.startFresh(), true);
  assert.deepEqual([app.current().stash, app.current().settings.unit], [EMPTY_STASH, 'yards']);
  assert.deepEqual(
    rows().map((r) => [r.body, r.spoiled]),
    [['x', 1]],
  );
});

test('a stash from a newer app is not touched and cannot be put aside', async () => {
  wipe();
  let app = await start();
  app.save({ stash: stash1() });
  phone.db.exec(`UPDATE versions SET body = '{"format":2}'`);
  app = await start();
  assert.deepEqual([app.current().phase, app.current().trouble], ['stuck', 'newer']);
  assert.deepEqual([app.startFresh(), app.openEarlier()], [false, false]);
  assert.equal(rows()[0].body, '{"format":2}');
});

test('a phone that will not open the file: try again later', async () => {
  wipe();
  let app = await start();
  app.save({ stash: stash1() });
  phone.opens = false;
  app = await start();
  assert.deepEqual(
    [app.current().trouble, app.startFresh(), app.damagedText()],
    ['storage', false, null],
  );
  phone.opens = true;
  app.open();
  assert.deepEqual([app.current().phase, app.current().stash], ['ready', stash1()]);
});

test('damaged settings do not keep anybody from their yarn', async () => {
  wipe();
  let app = await start();
  app.save({ stash: stash1(), settings: DEFAULT_SETTINGS });
  phone.db.exec("UPDATE extras SET body = '{}' WHERE name = 'settings'");
  app = await start();
  assert.deepEqual([app.current().phase, app.current().settingsLost], ['ready', true]);
  assert.deepEqual(app.current().stash, stash1());
  app.save({ settings: DEFAULT_SETTINGS });
  assert.equal(app.current().settingsLost, false);
});

test('a refusal is explained and nothing moves', () => {
  running();
  const before = shared.current().stash;
  assert.equal(
    act.change((s) => hold(s, 'n1', 'C', 80, 'h')),
    false,
  );
  assert.match(phone.alerts[0].body, /not that much free yarn/);
  assert.equal(shared.current().stash, before);
  phone.writes = 0;
  assert.equal(
    act.change((s) => hold(s, 'n1', 'C', 60, 'h')),
    false,
  );
  assert.match(phone.alerts[1].body, /would not store it/);
  assert.equal(phone.buzzes, 0);
});

test('a hold in full touches the project and counts as a finished task; the sample does not count', () => {
  const old = saveProject(stash1(), { ...stash1().projects[0], touchedOn: '2026-01-01' });
  const take = () =>
    act.change((s) => hold(s, 'n1', 'C', 60, 'h'), { projectId: 'cardi', needId: 'n1' });
  running(old);
  assert.equal(take(), true);
  assert.equal(shared.current().stash.projects[0].touchedOn, today);
  assert.deepEqual([phone.completed, phone.buzzes], [1, 1]);
  act.change((s) => release(s, 'h'), { projectId: 'cardi', needId: 'n1' });
  assert.equal(phone.completed, 1);
  act.change((s) => saveProject(s, { ...s.projects[0], status: 'done' }), { projectId: 'cardi' });
  assert.equal(phone.completed, 2);
  running(sampleStash(today));
  act.change(
    (s) =>
      saveProject(s, { ...s.projects.find((p) => p.id === 'sample-cardigan'), status: 'done' }),
    { projectId: 'sample-cardigan' },
  );
  assert.equal(phone.completed, 2);
});

/** Held for two months, so there is something to say. */
function forgotten() {
  const s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  return saveProject(s, { ...s.projects[0], touchedOn: addDays(today, -60) });
}

test('nudges: none before a yes, one after it, replaced and not stacked, gone when untrue', async () => {
  running(forgotten());
  nudger.noteVisit();
  await quiet();
  assert.deepEqual([phone.waiting.length, phone.asked], [0, 0]);
  assert.equal(await nudger.acceptNudges(), true);
  await quiet();
  assert.equal(phone.waiting.length, 1);
  assert.equal(phone.waiting[0].content.data.kind, 'held');
  assert.equal(shared.current().memory.waiting.kind, 'held');
  act.changeSettings({ nudgeHour: 9 });
  act.changeSettings({ nudgeHour: 11 });
  await quiet();
  assert.equal(phone.waiting.length, 1);
  assert.equal(phone.waiting[0].trigger.hour, 11);
  assert.equal(shared.current().memory.history.length, 0, 'planning is not showing');
  act.change((s) => release(s, 'h'), { projectId: 'cardi' });
  await quiet();
  assert.deepEqual([phone.waiting, shared.current().memory.waiting], [[], null]);
});

test('nudges: a no is a no, from the owner or the phone, and the sample never causes one', async () => {
  running(forgotten());
  nudger.declineNudges();
  await quiet();
  assert.deepEqual(
    [phone.waiting.length, shared.current().memory.answer, phone.asked],
    [0, 'no', 0],
  );
  phone.allows = false;
  assert.equal(await nudger.acceptNudges(), false);
  await quiet();
  assert.deepEqual([phone.waiting.length, shared.current().memory.answer], [0, 'no']);
  phone.allows = true;
  shared.save({ stash: sampleStash(addDays(today, -90)) });
  assert.equal(await nudger.acceptNudges(), true);
  await quiet();
  assert.equal(phone.waiting.length, 0);
});

test('copies: shared whole, swept on iOS at once and on Android at the next one', async () => {
  assert.equal(await copies.handOver('stash', 'csv', 'a,b\r\n'), true);
  assert.deepEqual(
    [phone.shared[0].name, phone.shared[0].text],
    [`skeinlot-stash-${today}.csv`, '\uFEFFa,b\r\n'],
  );
  assert.equal(phone.cache.size, 0);
  Platform.OS = 'android';
  await copies.handOver('stash', 'csv', 'a');
  assert.equal(phone.cache.size, 1);
  await copies.handOver('backup', 'json', '{}');
  assert.deepEqual([...phone.cache.keys()], [`skeinlot-backup-${today}.json`]);
  phone.cache.set('somebody-else.txt', '');
  copies.sweepCopies();
  assert.deepEqual([...phone.cache.keys()], ['somebody-else.txt']);
  phone.shareFails = true;
  assert.equal(await copies.handOver('stash', 'csv', 'a'), false);
});

test('restore: replaces stash and settings together; anything else leaves both alone', async () => {
  running(forgotten());
  const other = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 30)));
  const settings = { ...DEFAULT_SETTINGS, unit: 'yards' };
  assert.equal(await copies.pickBackup(), null, 'backed out');
  phone.picked = { text: 'holiday.jpg', size: 9_000_000 };
  assert.equal((await copies.pickBackup()).why, 'too-big');
  phone.picked = { text: '{"app":"other"}' };
  assert.equal((await copies.pickBackup()).why, 'not-ours');
  phone.picked = { text: writeBackup(other, settings, new Date()) };
  const file = await copies.pickBackup();
  assert.equal(file.ok, true);
  assert.deepEqual(shared.current().stash, forgotten(), 'picking alone changes nothing');
  phone.writes = 1;
  assert.equal(act.takeBackup(file), false);
  assert.deepEqual(
    [shared.current().stash, shared.current().settings.unit],
    [forgotten(), 'metres'],
  );
  phone.writes = Infinity;
  assert.equal(act.takeBackup(file), true);
  assert.deepEqual([shared.current().stash, shared.current().settings.unit], [other, 'yards']);
});

test('the sample goes onto an empty shelf only, and clearing removes nothing else', () => {
  running();
  assert.equal(act.loadSample(), false);
  assert.equal(act.clearSample(), false, 'real yarn is not cleared');
  assert.deepEqual(shared.current().stash, stash1());
  running(EMPTY_STASH);
  assert.equal(act.loadSample(), true);
  assert.equal(shared.current().sample, true);
  assert.equal(act.clearSample(), true);
  assert.deepEqual([shared.current().stash, shared.current().sample], [EMPTY_STASH, false]);
});
