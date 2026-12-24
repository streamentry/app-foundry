import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { phone, Platform, refresh } from './support/native.mjs';
import { book2, stop } from './kit.mjs';
import { exportBackup, parseBackup } from '../src/domain/backup.ts';
import { addDays, dayOf } from '../src/domain/days.ts';
import { lineOf, setCount } from '../src/domain/door.ts';
import { addStop } from '../src/domain/ledger.ts';
import { EMPTY_MEMORY } from '../src/domain/memory.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';

register('./support/hooks.mjs', import.meta.url);
const store = await import('../src/store.ts');
const reminders = await import('../src/services/reminders.ts');
const act = await import('../src/act.ts');
const files = await import('../src/services/files.ts');
const slips = await import('../src/slips.ts');
const { restoreFrom } = await import('../src/restore.ts');

const today = dayOf(new Date());
/** Lets the reminder queue run dry. */
const settled = async () => {
  for (let i = 0; i < 30; i += 1) await new Promise((done) => setImmediate(done));
};
const press = (text) =>
  phone.alerts
    .at(-1)
    .buttons.find((b) => b.text === text)
    .onPress();
const waiting = () =>
  addStop(book2(), stop('s1', 'cafe', addDays(today, -40), [['milk', 7, 0]]), today);
const row = (key) => phone.file.prepare('SELECT text FROM parts WHERE key = ?').get(key)?.text;

// The modules stay loaded; every test gets a phone that saved this book and nothing else.
beforeEach(async () => {
  await settled();
  refresh();
  Platform.OS = 'ios';
  if (store.getSnapshot().status === 'loading') store.load();
  assert.equal(
    store.commit({ book: waiting(), settings: DEFAULT_SETTINGS, memory: EMPTY_MEMORY }),
    true,
  );
  slips.dropAllSlips();
});

test('a yes schedules one reminder, planning again never stacks, and it goes when the crates are back', async () => {
  reminders.noteOpened();
  await settled();
  assert.equal(phone.scheduled.length, 0, 'permission alone is not a yes');
  reminders.askOnce();
  press('Tell me');
  await settled();
  assert.equal(phone.scheduled.length, 1);
  assert.match(phone.scheduled[0].content.body, /7 crates/);
  assert.doesNotMatch(JSON.stringify(phone.scheduled[0]), /Corner Cafe/);
  reminders.askOnce();
  assert.equal(phone.alerts.length, 1, 'answered once is enough');
  act.changeSettings({ overdueDays: 21 });
  act.changeSettings({ nudgeHour: 12 });
  await settled();
  assert.equal(phone.scheduled.length, 1);
  assert.equal(phone.scheduled[0].trigger.date.getHours(), 12);
  assert.equal(
    store.getSnapshot().memory.history.length,
    0,
    'planning again does not count as shown',
  );
  assert.equal(
    act.change((b) => addStop(b, stop('s2', 'cafe', today, [['milk', 0, 7]]), today)),
    true,
  );
  await settled();
  assert.equal(phone.scheduled.length, 0);
  assert.equal(store.getSnapshot().memory.pending, null);
});

test('Not now schedules nothing, clears what was pending, and is not asked again', async () => {
  phone.scheduled = [{ content: { title: 'left over' } }];
  reminders.askOnce();
  press('Not now');
  await settled();
  assert.equal(phone.scheduled.length, 0);
  assert.equal(JSON.parse(row('memory')).answer, 'no');
  act.changeSettings({ overdueDays: 14 });
  await settled();
  assert.equal(phone.scheduled.length, 0, 'the phone would allow it, the owner did not');
  reminders.askOnce();
  assert.equal(phone.alerts.length, 1);
});

test('leaving while the question is up is no answer: nothing is scheduled and it is asked again', async () => {
  reminders.askOnce();
  reminders.askOnce();
  assert.equal(phone.alerts.length, 1, 'not twice at once');
  act.changeSettings({ overdueDays: 14 });
  await settled();
  assert.equal(phone.scheduled.length, 0);
  assert.equal(JSON.parse(row('memory')).answer, null, 'after a restart there is still no answer');
  phone.alerts.at(-1).options.onDismiss();
  reminders.askOnce();
  assert.equal(phone.alerts.length, 2);
  press('Not now');
});

test('a refusal from the ledger is explained and changes nothing', () => {
  const before = store.getSnapshot().book;
  assert.equal(
    act.change((b) => addStop(b, stop('s3', 'cafe', addDays(today, 1), [['milk', 1, 0]]), today)),
    false,
  );
  assert.match(phone.alerts.at(-1).message, /has not come yet/);
  assert.equal(store.getSnapshot().book, before);
});

test('a currency change saves the values and the currency together or not at all', () => {
  assert.equal(act.changeSettings({ currency: 'EUR' }), true);
  const head = row('head');
  phone.writesLeft = 1;
  assert.equal(act.changeCurrency('JPY'), false);
  assert.equal(store.getSnapshot().settings.currency, 'EUR');
  assert.equal(store.getSnapshot().book.types[0].depositMinor, 450);
  assert.equal(row('head'), head, 'the first write was taken back');
  phone.writesLeft = Infinity;
  assert.equal(act.changeCurrency('JPY'), true);
  assert.equal(JSON.parse(row('head')).types[0].depositMinor, 5);
  assert.equal(JSON.parse(row('settings')).currency, 'JPY');
});

test('a half-counted slip survives midnight with the day it was started', () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-24T23:59:30').getTime() });
  try {
    slips.updateSlip('cafe', (s) => setCount(s, 'milk', 'out', 3));
    slips.updateSlip('cafe', (s) => setCount(s, 'milk', 'back', 1));
    mock.timers.setTime(new Date('2026-12-25T00:00:30').getTime());
    slips.updateSlip('cafe', (s) => setCount(s, 'milk', 'out', 4));
    assert.deepEqual(lineOf(slips.useSlip('cafe'), 'milk'), { out: 4, back: 1, lost: 0 });
    assert.equal(slips.useSlip('cafe').day, '2026-12-24');
    assert.equal(slips.useSlip('deli').day, null, 'one slip per customer');
    slips.updateSlip('deli', (s) => setCount(s, 'milk', 'out', 1));
    assert.equal(slips.slipOf('deli').day, '2026-12-25');
    slips.dropSlip('cafe');
    assert.deepEqual(slips.useSlip('cafe').lines, {});
  } finally {
    mock.timers.reset();
  }
});

test('a restore replaces book and settings together and drops what belonged to the old book', async () => {
  const other = addStop(book2(), stop('r1', 'deli', today, [['bread', 2, 0]]), today);
  const file = parseBackup(
    exportBackup(other, { ...DEFAULT_SETTINGS, business: 'North Bakery' }, 5),
  );
  slips.updateSlip('cafe', (s) => setCount(s, 'milk', 'out', 3));
  store.markBooked('s1');
  phone.cache.set('crateback-stops-2026-12-01.csv', 'old');
  phone.cache.set('something-else', 'not ours');
  const before = store.getSnapshot();
  phone.writesLeft = 1;
  assert.equal(restoreFrom(file), false);
  assert.equal(store.getSnapshot(), before);
  assert.equal(lineOf(slips.slipOf('cafe'), 'milk').out, 3, 'a failed restore keeps the slip');
  phone.writesLeft = Infinity;
  assert.equal(restoreFrom(file), true);
  assert.deepEqual(store.getSnapshot().book, other);
  assert.equal(store.getSnapshot().settings.business, 'North Bakery');
  assert.equal(store.getSnapshot().justBooked, null);
  assert.equal(lineOf(slips.slipOf('cafe'), 'milk').out, 0);
  assert.deepEqual([...phone.cache.keys()], ['something-else']);
});

test('an exported copy goes when the iOS sheet returns; on Android it stays until the next export', async () => {
  await files.shareCsv(waiting());
  assert.match(phone.shared[0].text, /Corner Cafe/);
  assert.equal(phone.cache.size, 0);
  Platform.OS = 'android';
  await files.shareCsv(waiting());
  assert.equal(phone.cache.size, 1);
  await files.shareBackup('{}');
  assert.deepEqual([...phone.cache.values()], ['{}'], 'one copy at most');
  files.clearCopies();
  assert.equal(phone.cache.size, 0);
});
