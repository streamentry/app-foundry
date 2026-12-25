import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { lawn, TODAY } from './support/lawn.mjs';
import { addDays, dayOf } from '../src/yard/day.ts';
import { DEFAULT_SETTINGS } from '../src/settings.ts';
import { EMPTY_MEMORY } from '../src/nudge/memory.ts';
import { editView, EMPTY_YARD, logRepair, mark, moveFlag, removeHead } from '../src/yard/change.ts';
import { phone, Platform, wipe } from './support/made-up-phone.mjs';

register('./support/swap-native.mjs', import.meta.url);
const store = await import('../src/keep/store.ts');
const act = await import('../src/phone/act.ts');
const bell = await import('../src/phone/bell.ts');
const send = await import('../src/phone/send.ts');
const pictures = await import('../src/phone/pictures.ts');
const { review } = await import('../src/phone/review.ts');
const { createReviewRequest } = await import('@foundry/review-request');

const calm = async () => {
  for (let i = 0; i < 40; i += 1) await new Promise((done) => setImmediate(done));
};
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const rowCount = () => phone.db.prepare('SELECT count(*) AS n FROM things').get().n;
const front = 'documents/pictures/a1b2c3d4-front.jpg';
const today = dayOf(Date.now());
const hurt = () => mark(lawn(), 'h1', { what: 'leaking', since: addDays(today, -9), note: '' });

/** Starts the app again on a phone that holds this yard. */
function phoneWith(yard, over = {}) {
  wipe();
  Platform.OS = 'ios';
  tables();
  store.open();
  assert.equal(store.now().state, 'open');
  phone.files.set(front, jpeg);
  assert.equal(
    store.save({ yard, settings: DEFAULT_SETTINGS, memory: EMPTY_MEMORY, ...over }, true),
    true,
  );
  phone.log = [];
}
/** The store keeps its connection, so a wiped phone needs its tables. */
const tables = () =>
  phone.db.exec(
    'CREATE TABLE IF NOT EXISTS things (seq INTEGER PRIMARY KEY, kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, UNIQUE (kind, id)); CREATE TABLE IF NOT EXISTS notes (name TEXT PRIMARY KEY, body TEXT NOT NULL)',
  );
beforeEach(async () => {
  await calm();
  phoneWith(lawn());
});

test('what was saved is there after a restart, and one tap writes one row', () => {
  assert.ok(act.change((y) => moveFlag(y, 'h1', { view: 'back', u: 1, v: 2 })));
  assert.deepEqual(phone.log, ['INSERT', 'INSERT'], 'the flag and the format');
  const was = store.now().yard;
  store.open();
  assert.deepEqual(store.now().yard, was);
  assert.ok(act.change((y) => removeHead(y, 'h1')));
  store.open();
  assert.equal(store.now().yard.heads.length, 3);
});

test('a full phone changes nothing, on the screen or on disk, and says so', () => {
  const was = store.now().yard;
  const rows = rowCount();
  phone.writesLeft = 1;
  assert.equal(
    act.change((y) =>
      logRepair(
        y,
        { id: 'r', on: TODAY, about: { kind: 'head', id: 'h1' }, did: 'x', part: '', cost: null },
        false,
      ),
    ),
    false,
  );
  assert.equal(store.now().yard, was);
  assert.equal(rowCount(), rows);
  assert.equal(phone.alerts.at(-1)[0], 'Not saved');
});

test('a refused change is explained and nothing is written', () => {
  assert.equal(
    act.change((y) => editView(y, 'front', { name: ' ' })),
    false,
  );
  assert.match(phone.alerts.at(-1)[1], /missing/);
  assert.deepEqual(phone.log, []);
  assert.throws(
    () =>
      act.change(() => {
        throw new TypeError('a fault of ours');
      }),
    TypeError,
  );
});

test('a damaged yard is never written over; laid aside, it stays with its pictures', async () => {
  phone.db.exec("UPDATE things SET body = '{\"id\":1' WHERE id = 'h2'");
  store.open();
  assert.equal(store.now().state, 'damaged');
  assert.equal(store.save({ yard: EMPTY_YARD }), false);
  bell.visited();
  await calm();
  assert.equal(phone.bell.length, 0);
  assert.equal(store.startAnew(), true);
  assert.deepEqual(store.now().yard, EMPTY_YARD);
  assert.equal(store.now().laidAside, true);
  act.tidyAlbum();
  assert.ok(phone.files.has(front), 'the laid aside yard still needs its picture');
  assert.match(store.rawRows(), /\{\\"id\\":1/);
  assert.equal(store.startAnew(), false, 'only a damaged yard can be laid aside');
});

test('data of a newer app is left alone', () => {
  phone.db.exec("INSERT OR REPLACE INTO notes VALUES ('format', '2')");
  store.open();
  assert.equal(store.now().state, 'newer');
  assert.equal(store.startAnew(), false);
  assert.equal(store.save({ yard: EMPTY_YARD }), false);
});

test('damaged settings fall back, stay quiet, and are whole again once they are set', async () => {
  phoneWith(hurt(), { memory: { ...EMPTY_MEMORY, answer: 'yes' } });
  phone.db.exec("UPDATE notes SET body = '{\"hour\":99}' WHERE name = 'settings'");
  store.open();
  assert.equal(store.now().settingsLost, true);
  bell.visited();
  await calm();
  assert.equal(phone.bell.length, 0, 'they may have said no');
  assert.ok(act.changeSettings({ hour: 12 }));
  await calm();
  assert.equal(store.now().settingsLost, false);
  assert.ok(phone.bell.length > 0);
});

test('nothing rings before a yes; then the plan follows the yard and never piles up', async () => {
  phoneWith(hurt());
  bell.visited();
  await calm();
  assert.equal(phone.bell.length, 0, 'the phone would allow it, the owner was not asked');
  assert.equal(await bell.acceptNudges(), true);
  await calm();
  const first = phone.bell.length;
  assert.ok(first > 0);
  assert.equal(phone.bell[0].trigger.type, 'calendar');
  assert.equal(phone.bell[0].trigger.hour, DEFAULT_SETTINGS.hour);
  for (let i = 0; i < 10; i += 1)
    act.change((y) => moveFlag(y, 'h2', { view: 'front', u: i, v: i }));
  await calm();
  assert.equal(phone.bell.length, first);
  assert.equal(store.now().memory.planned.length, first);
  act.changeSettings({
    nudges: { trouble: false, season: false, unwalked: false, bare: false },
  });
  await calm();
  assert.equal(phone.bell.length, 0);
  bell.declineNudges();
  act.changeSettings({ nudges: DEFAULT_SETTINGS.nudges });
  await calm();
  assert.equal(phone.bell.length, 0);
});

test('a phone that says no gets no nudges, and Android gets a moment with a channel', async () => {
  phoneWith(hurt());
  phone.allows = false;
  assert.equal(await bell.acceptNudges(), false);
  await calm();
  assert.equal(phone.bell.length, 0);
  phone.allows = true;
  Platform.OS = 'android';
  bell.replan();
  await calm();
  assert.equal(phone.bell[0].trigger.type, 'date');
  assert.equal(phone.bell[0].trigger.channelId, 'yard');
});

test('a backup goes out and comes back on another phone with its picture', async () => {
  const was = store.now().yard;
  assert.deepEqual(await send.sendBackup(), { sent: true, missing: 0 });
  const [{ bytes, uri }] = phone.sent;
  assert.match(uri, /zoneflag-backup-\d{4}-\d\d-\d\d\.zip$/);
  assert.ok(
    ![...phone.files.keys()].some((k) => k.startsWith('cache/outgoing')),
    'the copy is gone',
  );

  phoneWith(EMPTY_YARD);
  phone.files.clear();
  phone.files.set('documents/pictures/old1-unused.jpg', jpeg);
  phone.pick = bytes;
  const read = await send.pickBackup();
  assert.equal(read.ok, true);
  assert.ok(!phone.files.has('inbox/picked'));
  assert.deepEqual(store.now().yard, EMPTY_YARD, 'nothing happens before a yes');
  assert.equal(await act.restore(read), true);
  const yard = store.now().yard;
  const { file } = yard.views[0].picture;
  assert.notEqual(file, was.views[0].picture.file);
  assert.deepEqual(phone.files.get(`documents/pictures/${file}`), jpeg);
  assert.ok(!phone.files.has('documents/pictures/old1-unused.jpg'));
  assert.deepEqual(yard, editView(was, 'front', { picture: { ...was.views[0].picture, file } }));
  store.open();
  assert.deepEqual(store.now().yard, yard, 'also after a restart');
});

test('a restore that runs out of room leaves the old yard and no stray pictures', async () => {
  await send.sendBackup();
  phone.pick = phone.sent[0].bytes;
  const read = await send.pickBackup();
  const was = store.now().yard;
  const files = [...phone.files.keys()];
  for (const room of [0, 1, 3]) {
    phone.writesLeft = room;
    assert.equal(await act.restore(read), false, `${room}`);
    assert.equal(store.now().yard, was);
    assert.deepEqual([...phone.files.keys()], files);
  }
  phone.writesLeft = Infinity;
  store.open();
  assert.deepEqual(store.now().yard, was);
});

test('a picture that has gone missing is counted, and the rest is still saved', async () => {
  phone.files.delete(front);
  assert.deepEqual(await send.sendBackup(), { sent: true, missing: 1 });
  phone.pick = phone.sent[0].bytes;
  const read = await send.pickBackup();
  assert.equal(read.ok, true);
  assert.equal(read.yard.views[0].picture, null);
  assert.equal(read.yard.heads.length, 4);
});

test('no file, or the wrong file, changes nothing', async () => {
  assert.equal(await send.pickBackup(), null);
  phone.pick = new TextEncoder().encode('PK something');
  assert.deepEqual(await send.pickBackup(), { ok: false, why: 'not_ours' });
});

test('every paper and table can be sent, under a name that any system takes', async () => {
  assert.ok(await send.sendChart());
  assert.ok(await send.sendView({ ...store.now().yard.views[0], name: '../Côté "nord" / 1' }));
  assert.ok(await send.sendFlags());
  assert.ok(await send.sendRepairs());
  const names = phone.sent.map((s) => s.uri.replace('cache/outgoing/', ''));
  for (const name of names) assert.match(name, /^zoneflag-[\p{L}\p{N}-]+\.(pdf|csv)$/u);
  assert.match(new TextDecoder().decode(phone.sent[1].bytes), /data:image\/jpeg;base64/);
});

test('a picture comes in smaller, under a new name, and the source copy goes', async () => {
  phone.camera = {
    granted: true,
    result: { canceled: false, assets: [{ uri: 'cache/shot.jpg' }] },
  };
  phone.files.set('cache/shot.jpg', jpeg);
  const taken = await pictures.takePicture('camera', pictures.VIEW_EDGE);
  assert.equal(Math.max(taken.w, taken.h), pictures.VIEW_EDGE);
  assert.ok(pictures.isThere(taken));
  assert.ok(!phone.files.has('cache/shot.jpg') && !phone.files.has('cache/smaller.jpg'));
  assert.ok(act.change((y) => editView(y, 'back', { picture: taken })));
  act.tidyAlbum();
  assert.ok(pictures.isThere(taken));
  phone.writesLeft = 0;
  assert.equal(await pictures.takePicture('library', 100), 'failed');
  phone.camera = { granted: false, result: { canceled: true, assets: null } };
  assert.equal(await pictures.takePicture('camera', 100), 'refused');
  assert.equal(await pictures.takePicture('library', 100), 'cancelled');
});

test('a review is asked for after three finished tasks on three days, once, and noted before the call', async () => {
  const start = new Date('2027-05-01T10:00:00').getTime();
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: start });
  try {
    let asks = review;
    const update = (version) => {
      phone.version = version;
      asks = createReviewRequest('zoneflag');
    };
    const finish = async (day) => {
      mock.timers.setTime(start + day * 86_400_000);
      asks.completed();
      asks.atRest();
      mock.timers.tick(2000);
      await calm();
    };
    await finish(0);
    await finish(0);
    await finish(0);
    await finish(1);
    assert.equal(phone.reviews, 0, 'four tasks, but two days');
    await finish(2);
    assert.equal(phone.reviews, 1);
    assert.match(
      phone.log.find((l) => l.startsWith('review')),
      /"attemptVersion":"1\.0\.0"/,
    );
    for (const day of [3, 4, 200]) await finish(day);
    assert.equal(phone.reviews, 1, 'once for a version');
    update('1.1.0');
    await finish(201);
    assert.equal(phone.reviews, 2);
    update('1.2.0');
    for (const day of [202, 260, 320]) await finish(day);
    assert.equal(phone.reviews, 2, 'not twice in 120 days');
    phone.reviewFails = true;
    await finish(322);
    phone.reviewFails = false;
    await finish(323);
    assert.equal(phone.reviews, 2, 'a failed call was the attempt');
  } finally {
    mock.timers.reset();
    phone.version = '1.0.0';
  }
});

test('no review is asked for while something else is on the screen', async () => {
  phone.kv.set(
    'zoneflag-review-v1',
    JSON.stringify({
      completions: 5,
      days: ['2027-01-01', '2027-01-02', '2027-01-03'],
      lastCompletionAt: 1,
      attemptAt: null,
      attemptVersion: null,
    }),
  );
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    review.completed();
    review.atRest(() => false);
    mock.timers.tick(2000);
    await calm();
    review.atRest();
    mock.timers.tick(2000);
    await calm();
    assert.equal(phone.reviews, 0);
  } finally {
    mock.timers.reset();
  }
});
