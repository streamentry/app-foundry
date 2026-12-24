/** The real storage, action, file and notification code, over a stand-in for the phone. */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { writeBackup } from '../src/domain/backup.ts';
import { addDays, dayOf } from '../src/domain/days.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { line, shoulder, shut, test1 } from './kit.mjs';
import { device, Platform, reset } from './support/device.mjs';

register('./support/hooks.mjs', import.meta.url);
const ledger = await import('../src/state/ledger.ts');
const act = await import('../src/state/act.ts');
const nudger = await import('../src/services/nudger.ts');
const files = await import('../src/services/files.ts');

const TODAY = dayOf(new Date());
const LONG_AGO = addDays(TODAY, -3);
const settled = async () => {
  for (let i = 0; i < 30; i += 1) await new Promise((r) => setImmediate(r));
};
const restart = () => {
  ledger.forget();
  ledger.open();
  return ledger.current();
};
const ids = () => ledger.current().tests.map((t) => t.id);
const rows = (table) => device.sql.prepare(`SELECT * FROM ${table}`).all();
const waiting = () => [...device.scheduled.values()];
const put = (...tests) => assert.equal(ledger.save({ put: tests }), 'saved');

beforeEach(async () => {
  await settled();
  reset();
  Platform.OS = 'ios';
  assert.equal(restart().phase, 'ready');
});

test('what was saved is there after a restart, and one change writes one test', () => {
  put(shoulder(), test1({ id: 't2' }));
  device.room = 1;
  assert.equal(act.weigh('t2', line('cut', 'Loin', 500)), true);
  const { tests } = restart();
  assert.deepEqual(
    tests.map((t) => [t.id, t.lines.length]),
    [
      ['t1', 4],
      ['t2', 1],
    ],
  );
});

test('a full phone changes nothing, on the phone or on screen, and says so', () => {
  put(shoulder());
  device.room = 0;
  assert.equal(act.weigh('t1', line('cut', 'Neck', 100)), false);
  assert.equal(ledger.current().tests[0].lines.length, 4);
  assert.equal(device.alerts.length, 1);
  assert.equal(restart().tests[0].lines.length, 4);
});

test('a refusal is said in words', () => {
  put(shut());
  assert.equal(act.weigh('t1', line('cut', 'Neck', 100)), false);
  assert.equal(device.alerts.length, 1);
  assert.ok(device.alerts[0].every((t) => typeof t !== 'string' || t.length > 3));
});

test('one test that cannot be read is kept, counted, and leaves the others alone', async () => {
  put(shoulder(), test1({ id: 't2' }));
  device.sql.exec(`UPDATE tests SET body = '{"half' WHERE id = 't1'`);
  const kept = restart();
  assert.deepEqual([kept.phase, kept.damaged, ids()], ['ready', 1, ['t2']]);
  assert.equal(await files.sendDamaged(), true);
  assert.match(device.shared[0].text, /\{\\"half/);
  assert.equal(
    act.takeBackup({
      ok: true,
      tests: [shut({ id: 't1' })],
      settings: DEFAULT_SETTINGS,
      savedAt: new Date().toISOString(),
    }),
    true,
  );
  assert.deepEqual([restart().damaged, ids()], [1, ['t1']], 'a restore does not lose it either');
});

test('data from a newer version is left as it is', () => {
  put(shoulder());
  device.sql.exec(`UPDATE extras SET body = '2' WHERE name = 'format'`);
  const before = [rows('tests'), rows('extras')];
  const kept = restart();
  assert.deepEqual([kept.phase, kept.trouble], ['stuck', 'newer']);
  assert.equal(ledger.save({ put: [test1({ id: 'x' })] }), 'full');
  assert.deepEqual([rows('tests'), rows('extras')], before);
});

test('storage that does not open can be tried again', () => {
  put(shoulder());
  device.storageWorks = false;
  assert.equal(restart().trouble, 'storage');
  device.storageWorks = true;
  ledger.open();
  assert.deepEqual([ledger.current().phase, ids()], ['ready', ['t1']]);
});

test('a restore replaces everything or nothing', () => {
  put(shoulder(), test1({ id: 't2' }));
  const backup = {
    ok: true,
    tests: [shut({ id: 'a' }), shut({ id: 'b' })],
    settings: { ...DEFAULT_SETTINGS, unit: 'lb' },
    savedAt: '2026-05-06T12:00:00.000Z',
  };
  device.room = 2;
  assert.equal(act.takeBackup(backup), false);
  assert.deepEqual([ids(), restart().tests.length], [['t1', 't2'], 2]);
  device.room = Infinity;
  assert.equal(act.takeBackup(backup), true);
  const kept = restart();
  assert.deepEqual([ids(), kept.settings.unit, kept.copiedOn], [['a', 'b'], 'lb', '2026-05-06']);
});

test('a file that is not a good backup never gets as far as the book', async () => {
  put(shoulder());
  assert.equal(await files.pickBackup(), null, 'nothing picked');
  device.toPick = { text: '{"app":"other"}' };
  assert.deepEqual(await files.pickBackup(), { ok: false, why: 'not-ours' });
  device.toPick = { text: 'x', size: 900_000_000 };
  assert.deepEqual(await files.pickBackup(), { ok: false, why: 'too-big' });
  device.toPick = { text: writeBackup([shut({ id: 'a' })], DEFAULT_SETTINGS, new Date()) };
  assert.equal((await files.pickBackup()).tests[0].id, 'a');
  assert.deepEqual(ids(), ['t1']);
});

test('a file for sharing is gone once iOS is done with it', async () => {
  assert.equal(await files.handOver('tests', 'csv', 'a,b'), true);
  assert.match(device.shared[0].name, /^cutweigh-tests-\d{4}-\d\d-\d\d\.csv$/);
  assert.equal(device.shared[0].text, '\uFEFFa,b');
  assert.equal(device.files.size, 0);
  Platform.OS = 'android';
  await files.handOver('backup', 'json', '{}');
  assert.equal(device.files.size, 1, 'the other app may still be reading');
  files.sweep();
  assert.equal(device.files.size, 0);
  device.sheetOpens = false;
  assert.equal(await files.handOver('tests', 'csv', ''), false);
});

test('a closed test is one finished task, however often it is opened again', () => {
  put(shoulder());
  assert.equal(act.closeTicket('t1'), true);
  act.reopenTicket('t1');
  act.closeTicket('t1');
  assert.equal(device.completed, 1);
});

test('nobody is asked about nudges before the first closed test', async () => {
  put(shoulder({ touchedOn: LONG_AGO }));
  assert.equal(await nudger.accept(), false);
  assert.deepEqual([device.questions, ledger.current().memory.answer], [0, null]);
  act.closeTicket('t1');
  assert.equal(await nudger.accept(), true);
  assert.deepEqual([device.questions, ledger.current().memory.answer], [1, 'yes']);
});

test('a no is kept, from the owner or from the phone', async () => {
  put(shut());
  nudger.decline();
  assert.equal(restart().memory.answer, 'no');
  device.willAllow = false;
  assert.equal(await nudger.accept(), false);
  assert.equal(ledger.current().memory.answer, 'no');
});

const openTicket = async (over = {}) => {
  put(shut({ id: 'done', item: 'Brisket', lines: [line('cut', 'Point', 9_999, 9_000)] }));
  put(shoulder({ touchedOn: LONG_AGO, ...over }));
  await nudger.accept();
  await settled();
};

test('one nudge waits, stays when nothing changed, and goes when it stops being true', async () => {
  await openTicket();
  assert.equal(waiting().length, 1);
  assert.deepEqual(waiting()[0].content.data, { kind: 'open', subject: 't1' });
  const calls = device.scheduleCalls;
  nudger.replan();
  nudger.replan();
  await settled();
  assert.equal(device.scheduleCalls, calls);
  act.weigh('t1', line('waste', 'Waste', 500));
  await settled();
  assert.equal(waiting().length, 0);
});

test('iOS gets the hour on the wall, Android a moment', async () => {
  act.changeSettings({ nudgeHour: 9 });
  await openTicket();
  const { trigger } = waiting()[0];
  assert.deepEqual([trigger.type, trigger.hour, trigger.repeats], ['calendar', 9, false]);
  Platform.OS = 'android';
  act.changeSettings({ nudgeHour: 10 });
  await settled();
  assert.deepEqual([waiting()[0].trigger.type, waiting().length], ['date', 1]);
});

test('no nudge when the phone forbids it, or when the settings could not be read', async () => {
  await openTicket();
  device.permission = 'no';
  nudger.replan();
  await settled();
  assert.equal(waiting().length, 0);
  device.permission = 'yes';
  act.changeSettings({ target: 250 });
  await settled();
  assert.equal(waiting().length, 1);
  device.sql.exec(`UPDATE extras SET body = '{}' WHERE name = 'settings'`);
  assert.equal(restart().settingsLost, true);
  nudger.replan();
  await settled();
  assert.equal(waiting().length, 0);
  act.changeSettings({});
  await settled();
  assert.deepEqual([ledger.current().settingsLost, waiting().length], [false, 1]);
});

test('the day of the last backup is remembered', () => {
  assert.equal(ledger.current().copiedOn, null);
  act.noteBackup();
  assert.equal(restart().copiedOn, TODAY);
});

test('review 7: after settings were lost, choosing a method does not turn nudges back on', async () => {
  await openTicket();
  act.changeSettings({});
  device.sql.exec(`UPDATE extras SET body = '{}' WHERE name = 'settings'`);
  restart();
  act.changeSettings({ method: 'value' });
  await settled();
  assert.deepEqual(
    [waiting().length, Object.values(ledger.current().settings.nudges)],
    [0, [false, false, false]],
  );
});

test('review 2, 15: no rating prompt while the front page has bad news', () => {
  put(shoulder(), test1({ id: 't2' }));
  assert.equal(ledger.isCalm(), true);
  device.sql.exec(`UPDATE tests SET body = 'x' WHERE id = 't1'`);
  restart();
  assert.equal(ledger.isCalm(), false);
  device.sql.exec(`DELETE FROM tests WHERE id = 't1'`);
  device.sql.exec(`INSERT INTO extras (name, body) VALUES ('settings', '{}')`);
  restart();
  assert.equal(ledger.isCalm(), false);
});

test('review 2, 10: a closed test keeps its weight in, and the owner is told why', () => {
  put(shut());
  const { item, supplier, date, cost, note } = shut();
  assert.equal(act.editTest('t1', { item, supplier, date, cost, note, weight: 5 }), false);
  assert.match(device.alerts[0][1], /closed/i);
});
