import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';

register('./support/redirect.mjs', import.meta.url);
const { blank, device, relaunch } = await import('./support/device.mjs');
const roofs = await import('../src/keep/roofs.ts');
const { addJob, change, changePrefs, dropJob, restore } = await import('../src/keep/change.ts');
const { answerNudges, noteVisit, settled } = await import('../src/phone/nudges.ts');
const { giveBackup, givePdf, giveCsv, pickBundle, sweep } = await import('../src/phone/files.ts');
const { placeSerial } = await import('../src/model/job.ts');
const { writeBundle } = await import('../src/model/bundle.ts');
const { FIRST_PREFS } = await import('../src/model/prefs.ts');
const kit = await import('./kit.mjs');

const { at, batch, put } = kit;
/** The kit's clock stands still. Here the app reads the real one, so its jobs are from a moment ago. */
const recent = (job) => ({ ...job, madeAt: Date.now() - 1000, changedAt: Date.now() - 1000 });
const mapped = (map) => recent(kit.mapped(map));
const roof = (map) => recent(kit.roof(map));

const { store } = roofs;
const sql = (q, ...a) => device.sql.prepare(q).all(...a);
const half = () => recent(put(roof('xxx'), 0, 0, 'JKM240001'));
const restart = () => {
  relaunch();
  roofs.open();
};
beforeEach(() => {
  blank();
  // The first try meets the closed database of the test before and lets go of it.
  roofs.open();
  roofs.open();
  assert.equal(store().phase, 'open');
});

test('what was saved is there after a restart', () => {
  assert.equal(addJob(half()), true);
  assert.equal(
    change('job1', (j, now) => placeSerial(j, 'S', at(0, 1), 'JKM240002', now)),
    true,
  );
  const before = store().jobs;
  restart();
  assert.deepEqual(store().jobs, before);
});

test('a change that the phone cannot write is not shown either', () => {
  addJob(half());
  device.room = 0;
  assert.equal(
    change('job1', (j, now) => placeSerial(j, 'S', at(0, 1), 'JKM240002', now)),
    false,
  );
  assert.equal(store().jobs[0].faces[0].spots[1].serial, '');
  assert.equal(device.alerts[0].title, 'Not saved');
});

test('a refused change says why and writes nothing', () => {
  addJob(roof('.x'));
  const rows = sql('SELECT * FROM jobs');
  assert.equal(
    change('job1', (j, now) => placeSerial(j, 'S', at(0, 0), 'JKM240002', now)),
    false,
  );
  assert.match(device.alerts[0].body, /No module belongs here/);
  assert.deepEqual(sql('SELECT * FROM jobs'), rows);
});

test('one damaged job is kept as it is and does not lock the others', () => {
  addJob(half());
  addJob({ ...mapped('xx'), id: 'job2' });
  device.sql.exec(`UPDATE jobs SET body = '{"format":1,"job":{"id":"job1"' WHERE id = 'job1'`);
  restart();
  assert.deepEqual(
    store().jobs.map((j) => j.id),
    ['job2'],
  );
  assert.equal(store().unread, 1);
  change('job2', (j, now) => placeSerial(j, 'S', at(0, 1), 'JKM240009', now));
  assert.match(sql(`SELECT body FROM jobs WHERE id = 'job1'`)[0].body, /"id":"job1"$/);
  assert.match(roofs.unreadText(), /job1/);
});

test('a restore never writes over a damaged job, not even one with the same id', () => {
  addJob(half());
  device.sql.exec(`UPDATE jobs SET body = 'broken'`);
  restart();
  const file = writeBundle([half()], FIRST_PREFS, 5);
  assert.equal(restore(JSON.parse(file.text).jobs, FIRST_PREFS, 5), true);
  assert.equal(store().jobs.length, 1);
  assert.equal(store().unread, 1);
  assert.equal(sql(`SELECT * FROM jobs WHERE body = 'broken'`).length, 1);
  restart();
  assert.equal(store().jobs.length, 1);
  assert.equal(store().unread, 1);
});

test('a job from a newer app is left alone', () => {
  addJob(half());
  device.sql.exec(`UPDATE jobs SET body = json_set(body, '$.format', 2)`);
  restart();
  assert.equal(store().jobs.length, 0);
  assert.equal(store().unread, 1);
});

test('a restore that runs out of room changes nothing', () => {
  addJob(half());
  addJob({ ...half(), id: 'job2' });
  device.room = 2;
  assert.equal(restore([{ ...mapped('xx'), id: 'new' }], FIRST_PREFS, 5), false);
  assert.equal(store().jobs.length, 2);
  device.room = Infinity;
  restart();
  assert.deepEqual(new Set(store().jobs.map((j) => j.id)), new Set(['job1', 'job2']));
});

test('a restore takes the place of all jobs and settings', () => {
  addJob(half());
  const prefs = { ...FIRST_PREFS, company: 'Acme' };
  restore([{ ...mapped('xx'), id: 'new' }], prefs, 5);
  restart();
  assert.deepEqual(
    store().jobs.map((j) => j.id),
    ['new'],
  );
  assert.equal(store().prefs.company, 'Acme');
  assert.equal(store().memory.copiedAt, 5);
});

test('when the storage does not open, nothing is written and a second try can work', () => {
  addJob(half());
  relaunch();
  device.opens = false;
  roofs.open();
  assert.equal(store().phase, 'shut');
  assert.equal(addJob(roof('x')), false);
  device.opens = true;
  roofs.open();
  assert.equal(store().jobs.length, 1);
});

test('settings that cannot be read go back to the first ones and keep nudges silent', async () => {
  addJob(half());
  await answerNudges(true);
  await settled();
  assert.ok(device.scheduled.size > 0);
  device.sql.exec(`UPDATE bits SET body = '{' WHERE name = 'prefs'`);
  changePrefs({ company: 'x' });
  device.sql.exec(`UPDATE bits SET body = '{' WHERE name = 'prefs'`);
  restart();
  assert.equal(store().prefsLost, true);
  noteVisit();
  await settled();
  assert.equal(device.scheduled.size, 0);
  changePrefs({ company: 'y' });
  assert.equal(store().prefsLost, false);
});

test('nudges: nothing before a yes, a no is kept, and the phone can still say no', async () => {
  addJob(half());
  noteVisit();
  await settled();
  assert.equal(device.scheduled.size, 0);
  assert.equal(device.permission, 'undetermined', 'the phone was not asked');
  await answerNudges(false);
  assert.equal(store().memory.answer, 'no');
  assert.equal(device.permission, 'undetermined');
  device.willAllow = false;
  assert.equal(await answerNudges(true), false);
  await settled();
  assert.equal(device.scheduled.size, 0);
});

test('nudges are cancelled as soon as they are no longer true', async () => {
  addJob(half());
  await answerNudges(true);
  await settled();
  assert.equal(device.scheduled.size, 1);
  for (const [col, n] of [
    [1, 2],
    [2, 3],
  ])
    change('job1', (j, now) => placeSerial(j, 'S', at(0, col), batch(n), now));
  dropJob('job1');
  await settled();
  assert.equal(device.scheduled.size, 0);
  assert.deepEqual(store().memory.waiting, []);
});

test('many quick changes do not schedule many times', async () => {
  addJob(half());
  await answerNudges(true);
  await settled();
  const before = device.schedules;
  for (let i = 0; i < 20; i += 1) noteVisit();
  await settled();
  assert.equal(device.schedules, before, 'the same plan is left alone');
});

test('after Android dropped the schedule, it is made again', async () => {
  addJob(half());
  await answerNudges(true);
  await settled();
  device.scheduled.clear();
  noteVisit();
  await settled();
  assert.equal(device.scheduled.size, 1);
});

test('a finished job that is handed over counts once for the review, an open one or a sample does not', async () => {
  addJob(mapped('xx'));
  addJob({ ...half(), id: 'open' });
  addJob({ ...mapped('xx'), id: 'sample', sample: true });
  assert.equal(await givePdf(store().jobs.find((j) => j.id === 'open')), true);
  assert.equal(await givePdf(store().jobs.find((j) => j.id === 'sample')), true);
  assert.equal(device.completed, 0);
  await givePdf(store().jobs.find((j) => j.id === 'job1'));
  assert.equal(device.completed, 1);
  await giveCsv(store().jobs.find((j) => j.id === 'job1'));
  assert.equal(device.completed, 1, 'the CSV of the same finished map is the same task');
  assert.ok(store().jobs.find((j) => j.id === 'job1').sentAt > 0);
});

test('files are named after the job, and iOS leaves no copy behind', async () => {
  addJob({ ...mapped('xx'), name: 'Mill/Lane: "4"' });
  await givePdf(store().jobs[0]);
  assert.match(device.shared[0].uri, /\/Mill-Lane-4-roof-map\.pdf$/);
  assert.match(device.shared[0].text, /<!DOCTYPE html>/);
  assert.deepEqual([...device.files.keys()], []);
  device.os = 'android';
  await giveCsv(store().jobs[0]);
  assert.equal(device.shared[1].text.charCodeAt(0), 0xfeff);
  assert.ok(device.files.size > 0, 'Android may still be reading it');
  sweep();
  assert.equal(device.files.size, 0);
});

test('a name with nothing a file can be called by still gives a file', async () => {
  addJob({ ...mapped('xx'), name: '///' });
  await givePdf(store().jobs[0]);
  assert.match(device.shared[0].uri, /\/roof-map\.pdf$/);
});

test('a backup that went out is remembered; one that did not is not', async () => {
  addJob(half());
  device.sheet = false;
  assert.equal(await giveBackup(), 'failed');
  assert.equal(store().memory.copiedAt, null);
  device.sheet = true;
  assert.equal(await giveBackup(), 'given');
  assert.ok(store().memory.copiedAt > 0);
  device.picked = device.shared.at(-1).text;
  const read = await pickBundle();
  assert.deepEqual(read.jobs, store().jobs);
  assert.equal(await pickBundle(), null, 'nothing picked');
});
