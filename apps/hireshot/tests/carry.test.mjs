import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { bench, newPhone, settle } from './support/bench.mjs';
import { away, id, NOW, returned } from './support/hires.mjs';

const { commit, look, open } = await import('../src/shelf/store.ts');
const { changeSettings } = await import('../src/shelf/act.ts');
const { filesOf } = await import('../src/core/pairs.ts');
const { pickBox, sendBox, unpack } = await import('../src/device/carry.ts');
const { fileName } = await import('../src/device/parcel.ts');
const { sendReport, sendTable } = await import('../src/device/papers.ts');

const jpeg = (n) => new Uint8Array([0xff, 0xd8, 0xff, n, ...new Array(50 + n).fill(n)]);
const pictures = () =>
  [...bench.files.keys()].filter((p) => p.startsWith('doc/pictures/') && p.endsWith('.jpg'));
const put = (...hires) => {
  commit({ put: hires });
  hires.flatMap(filesOf).forEach((file, i) => bench.files.set(`doc/${file}`, jpeg(i + 1)));
};
/** Makes a backup on this phone and hands its bytes to a new one. */
const carried = async (over = {}) => {
  const outcome = await sendBox();
  const data = bench.shared.at(-1).data;
  newPhone(over);
  open();
  bench.files.set('picked.hireshot', data);
  bench.picked = 'picked.hireshot';
  return { outcome, data };
};

beforeEach(() => {
  newPhone();
  open();
});

test('a backup carries hires, settings and pictures to another phone', async () => {
  put(returned(NOW, 1, 2), away(2, 1));
  changeSettings({ depositDays: 30 });
  const contents = look()
    .hires.flatMap(filesOf)
    .map((f) => bench.files.get(`doc/${f}`));
  const { outcome } = await carried();
  assert.deepEqual(outcome, { sent: true, missing: 0, unread: 0 });
  const picked = await pickBox();
  assert.equal(picked.ok, true);
  assert.equal(look().hires.length, 0, 'nothing comes in before the user says so');
  assert.equal(await unpack(picked, 'replace'), 'done');
  assert.equal(look().hires.length, 2);
  assert.equal(look().settings.depositDays, 30);
  assert.deepEqual(
    look()
      .hires.flatMap(filesOf)
      .map((f) => bench.files.get(`doc/${f}`)),
    contents,
  );
  assert.deepEqual(bench.db.prepare('SELECT * FROM doomed').all(), []);
  open();
  assert.equal(look().hires.length, 2);
});

test('replacing removes the old hires and their files; adding keeps them and brings only what is missing', async () => {
  put(away(1, 1), away(2, 1));
  await carried();
  put(away(2, 2), away(3, 1));
  const mine = look().hires.find((h) => h.id === id(2));
  assert.equal(await unpack(await pickBox(), 'add'), 'done');
  assert.deepEqual(
    look()
      .hires.map((h) => h.id)
      .sort(),
    [id(1), id(2), id(3)],
  );
  assert.deepEqual(
    look().hires.find((h) => h.id === id(2)),
    mine,
  );
  assert.equal(pictures().length, 4);
  assert.equal(await unpack(await pickBox(), 'replace'), 'done');
  assert.deepEqual(
    look()
      .hires.map((h) => h.id)
      .sort(),
    [id(1), id(2)],
  );
  assert.equal(pictures().length, 2);
});

test('any damage refuses the whole backup and leaves the phone as it was', async () => {
  put(away(1, 2));
  const { data } = await carried();
  put(away(5, 1));
  const before = { hires: look().hires, files: pictures() };
  const spoil = (at) => {
    const copy = data.slice();
    copy[at] ^= 1;
    return copy;
  };
  const tries = {
    'cut short': data.slice(0, -10),
    'one byte more': new Uint8Array([...data, 0]),
    'head changed': spoil(0),
    'index changed': spoil(data.length - 100),
    'tail changed': spoil(data.length - 1),
    empty: new Uint8Array(),
    'some other file': new TextEncoder().encode('{"hires":[]}'.repeat(20)),
  };
  for (const [name, bytes] of Object.entries(tries)) {
    bench.files.set('picked.hireshot', bytes);
    assert.equal((await pickBox()).ok, false, name);
  }
  bench.files.set('picked.hireshot', spoil(40));
  const picked = await pickBox();
  assert.equal(picked.ok, true, 'a changed picture is found when it is unpacked');
  assert.equal(await unpack(picked, 'replace'), 'damaged');
  assert.deepEqual({ hires: look().hires, files: pictures() }, before);
});

test('a phone without room refuses before it writes, and one that fills up on the way loses nothing', async () => {
  put(away(1, 2));
  await carried();
  put(away(5, 1));
  const before = { hires: look().hires, files: pictures() };
  bench.disk = 10;
  assert.equal(await unpack(await pickBox(), 'replace'), 'no-room');
  assert.deepEqual({ hires: look().hires, files: pictures() }, before);
  bench.disk = 1e12;
  bench.room = 4;
  assert.notEqual(await unpack(await pickBox(), 'replace'), 'done');
  assert.deepEqual({ hires: look().hires, files: pictures() }, before);
});

test('a missing picture is left out of the backup and said', async () => {
  put(away(1, 2));
  bench.files.delete(`doc/${filesOf(look().hires[0])[0]}`);
  const { outcome } = await carried();
  assert.deepEqual(outcome, { sent: true, missing: 1, unread: 0 });
  assert.equal(await unpack(await pickBox(), 'replace'), 'done');
  assert.equal(look().hires[0].views[0].out.file, null);
  assert.equal(pictures().length, 1);
});

test('choosing no file does nothing', async () => {
  assert.equal(await pickBox(), null);
});

test('the report is made of small pictures and shared as one PDF; a missing picture does not stop it', async () => {
  put(returned(NOW, 1, 2));
  bench.files.delete(`doc/${filesOf(look().hires[0])[0]}`);
  assert.equal(await sendReport(look().hires[0]), true);
  assert.equal(bench.printed[0].match(/data:image\/jpeg/g).length, 3);
  assert.match(bench.printed[0], /Picture not on this phone/);
  assert.match(bench.shared[0].uri, /\.pdf$/);
  await settle();
  assert.deepEqual(
    [...bench.files.keys()].filter((p) => p.startsWith('cache/') && p.endsWith('g')),
    [],
  );
});

test('the table is shared as UTF-8 with a mark for spreadsheets', async () => {
  put(away(1, 1, { thing: 'Schürfkübel' }));
  assert.equal(await sendTable(), true);
  assert.deepEqual([...bench.shared[0].data.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.match(new TextDecoder().decode(bench.shared[0].data), /Schürfkübel/);
});

test('a record that cannot be read here can still come back out of a backup, beside the damaged one', async () => {
  put(away(1, 1), away(2, 1));
  await carried();
  put(away(1, 1));
  bench.db.prepare("UPDATE hires SET body = '{' WHERE id = ?").run(id(1));
  open();
  assert.equal(look().unread.length, 1);
  assert.equal(await unpack(await pickBox(), 'add'), 'done');
  assert.equal(look().hires.length, 2);
  open();
  assert.equal(look().hires.length, 2);
  assert.equal(look().unread.length, 1);
  for (const file of look().hires.flatMap(filesOf)) assert.ok(bench.files.has(`doc/${file}`));
});

test('a backup that could not be restored is not handed over', async () => {
  put(away(1, 1));
  bench.files.set(`doc/${filesOf(look().hires[0])[0]}`, new Uint8Array(30_000_001));
  assert.deepEqual(await sendBox(), { sent: false, missing: 0, unread: 0 });
  assert.equal(bench.shared.length, 0);
});

test('file names are plain whatever the hire is called', () => {
  assert.equal(fileName('../../etc/passwd', 'pdf'), 'etc passwd.pdf');
  assert.equal(fileName('Bagger 1,8 t / "Süd"', 'pdf'), 'Bagger 1 8 t Süd.pdf');
  assert.equal(fileName('///', 'pdf'), 'Hireshot.pdf');
});

test("on Android the picked file is the user's own and stays; on iOS the copy goes", async () => {
  put(away(1, 1));
  await carried({ os: 'android' });
  assert.equal((await pickBox()).ok, true);
  assert.ok(bench.files.has('picked.hireshot'));
  bench.os = 'ios';
  assert.equal((await pickBox()).ok, true);
  assert.ok(!bench.files.has('cache/inbox'));
});

test('a backup says how many hires could not be read and are not in it', async () => {
  put(away(1, 1), away(2, 1));
  bench.db.prepare("UPDATE hires SET body = '{' WHERE id = ?").run(id(1));
  open();
  const { outcome } = await carried();
  assert.deepEqual(outcome, { sent: true, missing: 0, unread: 1 });
});

test('two files on their way out at the same time do not get in the way of each other', async () => {
  put(returned(NOW, 1, 2));
  const [hire] = look().hires;
  const [backup, report, table] = await Promise.all([sendBox(), sendReport(hire), sendTable()]);
  assert.equal(backup.sent, true);
  assert.equal(report, true);
  assert.equal(table, true);
  assert.equal(bench.shared.length, 3);
  for (const { uri, data } of bench.shared) assert.ok(data?.length > 0, uri);
  assert.deepEqual(
    [...bench.files.keys()].filter((p) => p.startsWith('cache/')),
    [],
  );
});

test('a backup that fails does not take the report with it', async () => {
  put(returned(NOW, 1, 1));
  bench.os = 'android';
  assert.equal(await sendReport(look().hires[0]), true);
  bench.disk = 0;
  assert.equal((await sendBox()).sent, false);
  assert.ok(bench.files.has(bench.shared[0].uri));
});
