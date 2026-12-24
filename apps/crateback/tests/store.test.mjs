import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { phone, reset } from './support/native.mjs';
import { book2, stop } from './kit.mjs';
import { dayOf } from '../src/domain/days.ts';
import { addStop, holding, voidStop } from '../src/domain/ledger.ts';

register('./support/hooks.mjs', import.meta.url);

let copy = 0;
/** The app as after a cold start: fresh module state over whatever the phone still holds. */
async function start() {
  copy += 1;
  const store = await import(`../src/store.ts?start=${copy}`);
  store.load();
  return store;
}
const rows = () =>
  phone.file
    .prepare('SELECT key, text FROM parts ORDER BY key')
    .all()
    .map((r) => ({ ...r }));
const today = dayOf(new Date());

beforeEach(reset);

test('a booked stop, its void and the settings are there after a restart', async () => {
  let app = await start();
  assert.equal(app.getSnapshot().status, 'ready');
  const booked = addStop(book2(), stop('s1', 'cafe', today, [['milk', 3, 0]]), today);
  assert.equal(app.commit({ book: booked }), true);
  assert.equal(
    app.commit({ settings: { ...app.getSnapshot().settings, business: 'Hill Dairy' } }),
    true,
  );
  app = await start();
  assert.deepEqual(app.getSnapshot().book, booked);
  assert.equal(app.getSnapshot().settings.business, 'Hill Dairy');
  app.commit({ book: voidStop(booked, 's1', 5) });
  app = await start();
  assert.deepEqual(holding(app.getSnapshot().book, 'cafe'), {});
  assert.equal(app.getSnapshot().book.entries.length, 1);
});

test('a write that fails half way changes neither the file nor the screen', async () => {
  const app = await start();
  app.commit({ book: book2() });
  const before = rows();
  const shown = app.getSnapshot();
  // Two months are written. The first write succeeds, so only the transaction can take it back.
  let next = addStop(book2(), stop('s1', 'cafe', '2026-10-05', [['milk', 3, 0]]), '2026-12-24');
  next = addStop(next, stop('s2', 'cafe', '2026-11-05', [['milk', 3, 0]]), '2026-12-24');
  phone.writesLeft = 1;
  assert.equal(app.commit({ book: { ...shown.book, entries: next.entries } }), false);
  assert.equal(phone.writesLeft, 0, 'the first write went through');
  assert.equal(app.getSnapshot(), shown);
  assert.deepEqual(rows(), before);
});

const strip = (key) => key.replace(/^aside:\d+:/, '');

for (const [what, damage] of [
  [
    'a damaged month',
    () => phone.file.exec("UPDATE parts SET text = '[{' WHERE key LIKE 'lines:%'"),
  ],
  ['a missing head', () => phone.file.exec("DELETE FROM parts WHERE key = 'head'")],
]) {
  test(`${what}: the app says so, writes nothing, and setting aside keeps every row and the settings`, async () => {
    let app = await start();
    app.commit({
      book: addStop(book2(), stop('s1', 'cafe', today, [['milk', 3, 0]]), today),
      settings: { ...app.getSnapshot().settings, business: 'Hill Dairy' },
    });
    damage();
    const before = rows();
    app = await start();
    assert.equal(app.getSnapshot().status, 'failed');
    assert.equal(app.commit({ book: book2() }), false);
    assert.deepEqual(rows(), before, 'nothing was written over');
    assert.equal(
      JSON.parse(app.unreadableText()).rows.length,
      before.length - 1,
      'can be saved before anything else',
    );
    assert.equal(app.setAside(), true);
    assert.equal(app.getSnapshot().book.customers.length, 0);
    assert.equal(app.getSnapshot().settings.business, 'Hill Dairy');
    assert.equal(app.getSnapshot().aside, true);
    const kept = rows().map((r) => ({ ...r, key: strip(r.key) }));
    assert.deepEqual(
      kept.sort((a, b) => (a.key < b.key ? -1 : 1)),
      before,
    );
    app.commit({ book: book2() });
    app = await start();
    assert.equal(app.getSnapshot().book.customers.length, 2);
    const saved = JSON.parse(app.unreadableText()).rows;
    assert.deepEqual(
      saved.map((r) => strip(r.key)),
      before.map((r) => r.key).filter((k) => k !== 'settings'),
    );
  });
}

test('damaged settings alone: the book opens with the usual settings, and the old row is kept', async () => {
  let app = await start();
  app.commit({ book: book2() });
  phone.file.exec("INSERT OR REPLACE INTO parts VALUES ('settings', '{}')");
  app = await start();
  assert.deepEqual([app.getSnapshot().status, app.getSnapshot().settingsReset], ['ready', true]);
  assert.equal(app.getSnapshot().book.customers.length, 2);
  assert.equal(app.getSnapshot().settings.overdueDays, 28);
  assert.equal(rows().find((r) => r.key === 'settings').text, '{}', 'reading changes nothing');
  assert.equal(app.commit({ settings: { ...app.getSnapshot().settings, overdueDays: 14 } }), true);
  assert.equal(app.getSnapshot().aside, true);
  assert.equal(rows().find((r) => strip(r.key) === 'settings' && r.key !== 'settings').text, '{}');
  app = await start();
  assert.deepEqual(
    [app.getSnapshot().settingsReset, app.getSnapshot().settings.overdueDays],
    [false, 14],
  );
});

test('a phone that will not open the file is a failure, and trying again can succeed', async () => {
  let app = await start();
  app.commit({ book: book2() });
  phone.locked = true;
  app = await start();
  assert.deepEqual([app.getSnapshot().status, app.getSnapshot().failure], ['failed', 'storage']);
  assert.equal(app.setAside(), false);
  assert.equal(app.unreadableText(), null);
  phone.locked = false;
  app.load();
  assert.equal(app.getSnapshot().book.customers.length, 2);
});

test('setting aside a healthy book does nothing but open it', async () => {
  let app = await start();
  app.commit({ book: book2() });
  const before = rows();
  assert.equal(app.setAside(), false, 'nothing failed');
  phone.locked = true;
  app = await start();
  phone.locked = false;
  assert.equal(app.setAside(), true);
  assert.equal(app.getSnapshot().book.customers.length, 2);
  assert.equal(app.getSnapshot().aside, false);
  assert.deepEqual(rows(), before);
});

test('a book from a newer app is never set aside', async () => {
  let app = await start();
  app.commit({ book: book2() });
  phone.file.exec(`UPDATE parts SET text = '{"version":2}' WHERE key = 'head'`);
  const before = rows();
  app = await start();
  assert.equal(app.getSnapshot().failure, 'newer_version');
  assert.equal(app.setAside(), false);
  assert.deepEqual(rows(), before);
});
