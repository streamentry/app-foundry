import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { calm, newPhone, phone } from './support/pretend.mjs';
import { busyShop, draft, find, must, supplier, TODAY } from './support/shop.mjs';

const { commit, look, open, openReadable, atticText, startOver } =
  await import('../src/keep/store.ts');
const { act, changePlaces, changePrefs, takeBackup } = await import('../src/keep/act.ts');
const { answerNudges, replan, welcome } = await import('../src/phone/bell.ts');
const { pickBackup, sendBackup, sendTable } = await import('../src/phone/papers.ts');
const { USUAL } = await import('../src/logic/prefs.ts');
const { handOver, pull, saveCore, saveSupplier } = await import('../src/logic/shop.ts');
const { dayOf, plus } = await import('../src/logic/day.ts');

const now = dayOf(new Date());
/** The busy shop, moved so that its days lie around the real today. */
const load = () => assert.equal(commit({ shop: busyShop() }), 'saved');

beforeEach(async () => {
  await calm();
  newPhone();
  open(true);
});

test('a new phone starts with an empty board', () => {
  assert.equal(look().phase, 'ready');
  assert.deepEqual(look().shop, { suppliers: [], cores: [] });
  assert.equal(look().recall.answer, null);
});

test('what was saved is there after a restart', () => {
  load();
  commit({ prefs: { ...USUAL, business: 'Ortiz' }, copiedOn: TODAY });
  open(true);
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  assert.deepEqual([...look().shop.cores].sort(byId), [...busyShop().cores].sort(byId));
  assert.equal(look().prefs.business, 'Ortiz');
  assert.equal(look().copiedOn, TODAY);
});

test('one changed core is one written row', () => {
  load();
  const before = phone.writes;
  commit({ shop: must(pull(look().shop, 'alt', TODAY, TODAY)) });
  assert.equal(phone.writes - before, 1);
});

test('a full phone changes nothing, on disk or on screen', () => {
  load();
  phone.room = 1;
  const next = must(handOver(look().shop, ['sta', 'cal'], TODAY, '', TODAY));
  assert.equal(commit({ shop: next }), 'full');
  assert.equal(find(look().shop, 'sta').returned, null);
  phone.room = Infinity;
  open(true);
  assert.equal(find(look().shop, 'sta').returned, null);
  assert.equal(find(look().shop, 'cal').returned, null);
});

test('one unreadable core stops the board, and the rest can be opened without losing it', () => {
  load();
  phone.db.exec(`UPDATE core SET body = '{"id":"alt"' WHERE id = 'alt'`);
  open(true);
  assert.deepEqual(
    [look().phase, look().trouble, look().bad, look().shop.cores.length],
    ['broken', 'records', 1, 0],
  );
  assert.equal(commit({ prefs: USUAL }), 'refused');
  assert.match(atticText(), /\{\\"id\\":\\"alt\\"/);
  assert.equal(openReadable(), true);
  assert.equal(look().phase, 'ready');
  assert.equal(look().shop.cores.length, 5);
  assert.equal(look().attic, true);
  assert.match(atticText(), /alt/);
});

test('one damaged supplier does not take its sound cores along', () => {
  load();
  phone.db.exec(`UPDATE supplier SET body = '{' WHERE id = 'north'`);
  open(true);
  assert.deepEqual([look().phase, look().bad, look().sound], ['broken', 1, 7]);
  assert.equal(openReadable(), true);
  assert.equal(look().shop.cores.length, 6);
  const north = look().shop.suppliers.find((s) => s.id === 'north');
  assert.deepEqual([north.name, north.windowDays], ['Unknown supplier', null]);
  assert.equal(phone.db.prepare('SELECT count(*) AS n FROM attic').get().n, 1);
  open(true);
  assert.equal(look().phase, 'ready');
  assert.equal(look().shop.cores.length, 6);
});

test('two lost suppliers stay two, and a row that is missing altogether is made up for', () => {
  load();
  phone.db.exec(
    `UPDATE supplier SET body = '{' WHERE id = 'north'; DELETE FROM supplier WHERE id = 'mill'`,
  );
  open(true);
  assert.deepEqual([look().phase, look().bad], ['broken', 2]);
  assert.equal(openReadable(), true);
  assert.deepEqual(
    look()
      .shop.suppliers.map((s) => s.name)
      .sort(),
    ['Unknown supplier', 'Unknown supplier 2'],
  );
  assert.equal(look().shop.cores.length, 6);
});

test('starting over keeps every old row on the phone', () => {
  load();
  phone.db.exec(`UPDATE supplier SET body = 'x'`);
  open(true);
  assert.equal(look().phase, 'broken');
  assert.equal(startOver(), true);
  assert.deepEqual(look().shop, { suppliers: [], cores: [] });
  assert.equal(phone.db.prepare('SELECT count(*) AS n FROM attic').get().n, 8);
});

test('data of a newer version is left alone', () => {
  load();
  phone.db.exec('PRAGMA user_version = 9');
  open(true);
  assert.equal(look().trouble, 'newer');
  assert.equal(startOver(), false);
  assert.equal(openReadable(), false);
  assert.equal(phone.db.prepare('SELECT count(*) AS n FROM core').get().n, 6);
});

test('storage that does not open is said, not papered over', () => {
  newPhone({ locked: true });
  open(true);
  assert.deepEqual([look().phase, look().trouble], ['broken', 'storage']);
  phone.locked = false;
  open(true);
  assert.equal(look().phase, 'ready');
});

test('unreadable settings do not stop the board, but nudges stay silent', async () => {
  load();
  phone.db.exec(`INSERT OR REPLACE INTO note (name, body) VALUES ('prefs', '{"warnDays":0}')`);
  open(true);
  assert.equal(look().phase, 'ready');
  assert.equal(look().prefsLost, true);
  await answerNudges('yes');
  await calm();
  assert.equal(phone.bell.size, 0);
  assert.equal(changePrefs({ warnDays: 14 }), true);
  assert.equal(look().prefsLost, false);
});

test('a refused step is explained and saves nothing', () => {
  load();
  const writes = phone.writes;
  assert.equal(
    act((shop) => handOver(shop, ['alt'], now, '', now)),
    false,
  );
  assert.equal(phone.alerts.length, 1);
  assert.ok(phone.alerts[0].message.length > 10);
  assert.equal(phone.writes, writes);
  assert.equal(phone.tasks, 0);
});

test('a hand-over and a closed core are finished tasks, moving to the van is not', () => {
  act((shop) => saveSupplier(shop, supplier()));
  act((shop) => saveCore(shop, draft({ bought: now, returnBy: plus(now, 30) }), 'job', now));
  act((shop) => pull(shop, 'alt', now, now));
  assert.equal(phone.tasks, 0);
  act((shop) => handOver(shop, ['alt'], now, '', now), 'task');
  assert.equal(phone.tasks, 1);
  assert.equal(phone.buzz, 4);
});

test('dropping the cents keeps every figure or changes nothing', () => {
  load();
  assert.equal(changePlaces(0), false, '60.50 has cents');
  assert.equal(find(look().shop, 'alt').charge, 4500);
  assert.equal(look().prefs.coin.places, 2);
  act((shop) => saveCore(shop, { ...find(shop, 'cal'), charge: 6000 }, 'job', now));
  assert.equal(changePlaces(0), true);
  assert.equal(find(look().shop, 'alt').charge, 45);
  assert.deepEqual(find(look().shop, 'tur').end, {
    kind: 'credited',
    day: '2026-10-20',
    amount: 150,
  });
});

test('nothing is scheduled before a yes, and a no at the phone counts as a no', async () => {
  load();
  await replan();
  assert.equal(phone.bell.size, 0);
  assert.equal(phone.asked, 0);
  phone.allowed = false;
  assert.equal(await answerNudges('yes'), false);
  assert.equal(look().recall.answer, 'no');
  assert.equal(phone.bell.size, 0);
});

/** One core whose window ends in five days. */
const soon = () => {
  act((shop) => saveSupplier(shop, supplier()));
  act((shop) => saveCore(shop, draft({ bought: now, returnBy: plus(now, 5) }), 'job', now));
};

test('after a yes the next nudges wait on the phone and go when their reason goes', async () => {
  soon();
  assert.equal(await answerNudges('yes'), true);
  await calm();
  assert.ok(phone.bell.size >= 1 && phone.bell.size <= 3);
  const [first] = phone.bell.values();
  assert.equal(first.trigger.type, 'calendar');
  assert.equal(first.content.data.kind, 'window');
  assert.equal(look().recall.waiting.length, phone.bell.size);
  act((shop) => pull(shop, 'alt', now, now));
  act((shop) => handOver(shop, ['alt'], now, '', now));
  await calm();
  assert.ok([...phone.bell.values()].every((n) => n.content.data.kind === 'credit'));
});

test('Android gets a moment and a channel, and a visit is remembered', async () => {
  phone.os = 'android';
  soon();
  await answerNudges('yes');
  await calm();
  const [first] = phone.bell.values();
  assert.equal(first.trigger.type, 'date');
  assert.ok(first.trigger.channelId);
  welcome();
  await calm();
  assert.equal(look().recall.hours.length, 1);
  assert.ok(look().recall.lastVisit > 0);
});

const files = () => [...phone.cache.values()].filter((text) => text !== null).length;
test('files are handed over whole and do not stay behind on iOS', async () => {
  assert.equal(await sendTable('ä;1'), true);
  assert.equal(phone.shared[0].text, '\uFEFFä;1');
  assert.match(phone.shared[0].uri, /Coreturn cores \d{4}-\d\d-\d\d\.csv$/);
  assert.equal(phone.cache.size, 0);
  phone.os = 'android';
  await sendBackup('{}');
  assert.equal(files(), 1, 'the other app may still be reading');
  await sendBackup('{}');
  assert.equal(files(), 1);
});

test('a backup replaces shop and settings together, and a bad one nothing', async () => {
  const { writeBackup } = await import('../src/logic/backup.ts');
  assert.equal(await pickBackup(), null);
  phone.picked = '{"app":"other"}';
  assert.deepEqual(await pickBackup(), { ok: false, why: 'not-a-backup' });
  phone.picked = writeBackup(busyShop(), { ...USUAL, business: 'Ortiz' }, 1_766_000_000_000);
  soon();
  const read = await pickBackup();
  assert.equal(takeBackup(read), true);
  assert.equal(look().shop.cores.length, 6);
  assert.equal(look().prefs.business, 'Ortiz');
  open(true);
  assert.equal(look().shop.cores.length, 6);
});
