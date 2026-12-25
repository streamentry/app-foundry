/** The real storage, action, file and notification code over the stand-in device. */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { device, reset } from './support/device.mjs';
import { addDays, dayOf } from '../src/domain/days.ts';
import { DEFAULT_HOUSE } from '../src/domain/house.ts';
import { writeBackup } from '../src/domain/backup.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { act, ids, recital } from './kit.mjs';

register('./support/loader.mjs', import.meta.url);
const store = await import('../src/state/store.ts');
const acts = await import('../src/state/act.ts');
const files = await import('../src/services/files.ts');
const nudger = await import('../src/services/nudger.ts');

const today = dayOf(new Date());
const calm = async () => {
  for (let i = 0; i < 60; i += 1) await new Promise((r) => setImmediate(r));
};
/** As if the app had been killed and opened again. */
const relaunch = () => {
  store.forget();
  store.open();
  return store.current();
};
const show = (over) =>
  recital([act('a'), act('b', { setupId: 'cello' }), act('c')], {
    date: addDays(today, 10),
    ...over,
  });
const one = (id = 'r1') => store.current().recitals.find((r) => r.id === id);

beforeEach(async () => {
  await calm();
  reset();
  relaunch();
});

test('a fresh phone: an empty book, the starting table, nothing to report', () => {
  const s = store.current();
  assert.deepEqual([s.phase, s.recitals, s.house], ['ready', [], DEFAULT_HOUSE]);
  assert.deepEqual([s.settings, s.settingsLost, s.aside], [DEFAULT_SETTINGS, false, 0]);
});

test('what was saved is there after the app was killed', () => {
  assert.equal(acts.putRecital(show()), true);
  acts.changeItems('r1', (items) => [...items].reverse());
  assert.equal(ids(relaunch().recitals[0].items), 'c b a');
});

test('killed in the middle of the recital: the run goes on where it was', () => {
  acts.putRecital(show({ date: today }));
  acts.tapRun('r1', 'start');
  acts.tapRun('r1', 'finish');
  acts.tapRun('r1', 'start');
  const before = one().run;
  assert.equal(before.marks.length, 2);
  assert.deepEqual(relaunch().recitals[0].run, before);
  assert.equal(acts.tapRun('r1', 'finish'), true);
  assert.equal(one().run.marks.at(-1).to !== null, true);
});

test('while it runs, and after, the programme is locked', () => {
  acts.putRecital(show());
  acts.tapRun('r1', 'start');
  assert.equal(
    acts.changeItems('r1', () => []),
    false,
  );
  assert.equal(one().items.length, 3);
  assert.equal(acts.clearRun('r1'), true);
  assert.equal(
    acts.changeItems('r1', (i) => i.slice(1)),
    true,
  );
});

test('undo goes back step by step, for this recital only', () => {
  acts.putRecital(show());
  acts.putRecital(show({ id: 'r2' }));
  acts.changeItems('r1', (i) => [i[1], i[0], i[2]]);
  acts.changeItems('r1', (i) => i.slice(0, 2));
  assert.equal(store.current().past.r2, undefined);
  acts.undoItems('r1');
  assert.equal(ids(one().items), 'b a c');
  acts.undoItems('r1');
  assert.equal(ids(one().items), 'a b c');
  assert.equal(acts.undoItems('r1'), false);
});

test('a change that changes nothing is not a step', () => {
  acts.putRecital(show());
  acts.changeItems('r1', (i) => i);
  assert.equal(store.current().past.r1, undefined);
});

test('a full phone: nothing changes, on the phone or on the screen, and it is said', () => {
  acts.putRecital(show());
  device.full = true;
  assert.equal(
    acts.changeItems('r1', () => []),
    false,
  );
  assert.equal(one().items.length, 3);
  assert.equal(device.alerts.length, 1);
  device.full = false;
  assert.equal(relaunch().recitals[0].items.length, 3);
});

test('a damaged recital goes back to the version before it, and the others are not touched', () => {
  acts.putRecital(show());
  acts.changeItems('r1', (i) => i.slice(1));
  acts.putRecital(show({ id: 'r2', name: 'Other' }));
  device.db.exec("UPDATE recitals SET body = '{oops' WHERE id = 'r1'");
  const s = relaunch();
  assert.equal(s.phase, 'ready');
  assert.deepEqual(s.recitals.map((r) => r.items.length).sort(), [3, 3]);
  assert.equal(s.aside, 1);
  assert.match(store.asideText(), /oops/);
});

test('damaged through and through: put aside, kept, and the rest opens', () => {
  acts.putRecital(show());
  acts.putRecital(show({ id: 'r2' }));
  device.db.exec("UPDATE recitals SET body = '7', prior = '8' WHERE id = 'r1'");
  const s = relaunch();
  assert.deepEqual([s.recitals.map((r) => r.id), s.aside], [['r2'], 2]);
  assert.equal(relaunch().aside, 2, 'not once more at every start');
  assert.equal(acts.dropAside(), true);
  assert.deepEqual([relaunch().aside, store.asideText()], [0, null]);
});

test('a damaged table does not take the recitals with it', () => {
  acts.changeHouse((h) => ({ ...h, setups: [...h.setups, { id: 'harp', name: 'Harp', gel: 6 }] }));
  acts.putRecital(show({ items: [act('a', { setupId: 'harp' })] }));
  device.db.exec("UPDATE desk SET body = 'x' WHERE name = 'house'");
  const s = relaunch();
  assert.equal(s.recitals.length, 1);
  assert.ok(s.house.setups.some((x) => x.id === 'harp'));
  assert.equal(s.aside, 1);
});

test('made by a newer version, or no storage at all: the app stops and writes nothing', () => {
  acts.putRecital(show());
  device.db.exec("UPDATE desk SET body = '2' WHERE name = 'format'");
  assert.deepEqual([relaunch().phase, store.current().trouble], ['stuck', 'newer']);
  assert.equal(acts.putRecital(show({ id: 'x' })), false);
  device.broken = true;
  assert.deepEqual([relaunch().phase, store.current().trouble], ['stuck', 'storage']);
  device.broken = false;
  device.db.exec("UPDATE desk SET body = '1' WHERE name = 'format'");
  assert.equal(relaunch().recitals.length, 1);
});

test('a recital that could not be read back is never written', () => {
  assert.equal(acts.putRecital(show({ date: 'someday' })), false);
  assert.equal(store.current().recitals.length, 0);
});

test('a restore replaces everything or nothing, and undo does not reach across it', async () => {
  acts.putRecital(show());
  acts.changeItems('r1', (i) => i.slice(1));
  const book = { recitals: [show({ id: 'new' })], house: DEFAULT_HOUSE };
  device.pick = { text: writeBackup(book, { ...DEFAULT_SETTINGS, clock: '24' }, new Date()) };
  const read = await files.pickBackup();
  assert.equal(read.ok, true);
  device.full = true;
  assert.equal(acts.restore(read), false);
  assert.equal(one().id, 'r1');
  device.full = false;
  assert.equal(acts.restore(read), true);
  const s = relaunch();
  assert.deepEqual([s.recitals.map((r) => r.id), s.settings.clock], [['new'], '24']);
  assert.deepEqual(store.current().past, {});
  device.pick = { text: 'x', size: 9e9 };
  assert.equal((await files.pickBackup()).why, 'too-big');
  device.pick = null;
  assert.equal(await files.pickBackup(), null);
});

test('a copy for next year: the acts without the run, and nothing shared with the old one', () => {
  acts.putRecital(show());
  acts.tapRun('r1', 'start');
  const id = acts.copyRecital(one('r1'));
  const copy = one(id);
  assert.deepEqual([copy.run, copy.sample, copy.items.length], [null, false, 3]);
  const old = new Set(one('r1').items.map((i) => i.id));
  assert.ok(copy.items.every((i) => !old.has(i.id)));
});

test('the sample comes once and goes completely', () => {
  assert.equal(acts.addSample(), true);
  assert.equal(acts.addSample(), false);
  assert.equal(acts.removeRecital('sample-recital'), true);
  assert.equal(relaunch().recitals.length, 0);
});

test('only a real run to its end counts for the review request', () => {
  acts.putRecital(show({ date: today }));
  for (let i = 0; i < 3; i += 1) {
    acts.tapRun('r1', 'start');
    acts.tapRun('r1', 'finish');
  }
  assert.equal(device.completions, 1);
  acts.tapRun('r1', 'undo');
  acts.tapRun('r1', 'finish');
  assert.equal(device.completions, 1, 'taking back and finishing again is the same recital');
});

test('papers: a PDF with a name, swept away afterwards on iOS, kept for the reader on Android', async () => {
  acts.putRecital(show());
  assert.equal(await files.sharePaper(one(), DEFAULT_HOUSE, 'programme', false), true);
  const [sent] = device.shared;
  assert.match(sent.name, /^wingcall-programme-.*\.pdf$/);
  assert.match(sent.text, /^PDF of <!DOCTYPE/);
  assert.equal(device.files.size, 0);
  device.os = 'android';
  assert.equal(await files.sharePaper(one(), DEFAULT_HOUSE, 'csv', false), true);
  assert.equal(device.files.size, 1);
  files.sweep();
  assert.equal(device.files.size, 0);
  assert.ok(device.shared[1].text.startsWith('\uFEFFNo.,'));
  device.noSheet = true;
  assert.equal(await files.sharePaper(one(), DEFAULT_HOUSE, 'call-sheet', false), false);
});

test('nudges: nothing before a yes, then what the book asks for, and gone when it is no longer true', async () => {
  const missing = show({ items: [act('a', { seconds: null }), act('b')] });
  acts.putRecital(missing);
  await calm();
  assert.deepEqual([device.asked, device.pending.size], [0, 0]);
  assert.equal(await nudger.sayYes(), true);
  await calm();
  assert.ok(device.pending.size >= 1);
  const [n] = device.pending.values();
  assert.equal(n.content.data.recitalId, 'r1');
  assert.equal(n.trigger.type, 'calendar');
  assert.equal(store.current().memory.queue.length, device.pending.size);
  acts.changeItems('r1', (items) => items.map((i) => ({ ...i, seconds: 60 })));
  await calm();
  assert.equal(device.pending.size, 0);
});

test('nudges: the phone says no, or the settings were lost', async () => {
  device.grants = false;
  assert.equal(await nudger.sayYes(), false);
  assert.equal(store.current().memory.answer, 'no');
  device.grants = true;
  await nudger.sayYes();
  acts.putRecital(show({ items: [act('a', { seconds: null })] }));
  await calm();
  assert.ok(device.pending.size > 0);
  device.db.exec("INSERT OR REPLACE INTO desk (name, body) VALUES ('settings', '{}')");
  assert.equal(relaunch().settingsLost, true);
  nudger.replan();
  await calm();
  assert.equal(device.pending.size, 0, 'a switch that was off may have been lost');
  acts.changeSettings({});
  await calm();
  assert.ok(device.pending.size > 0);
});
