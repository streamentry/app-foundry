import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { bench, newPhone, settle } from './support/bench.mjs';
import { allBack, away, draft, fresh, id, must, NOW, returned, withOut } from './support/hires.mjs';

const { commit, look, open } = await import('../src/shelf/store.ts');
const { forget, take, work, changeSettings } = await import('../src/shelf/act.ts');
const { finishBack, finishOut, clearPictures, setReading } = await import('../src/core/hire.ts');
const { filesOf } = await import('../src/core/pairs.ts');
const { retry } = await import('../src/shelf/pictures.ts');
const { create } = await import('../src/core/hire.ts');

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 1]);
const pictures = () =>
  [...bench.files.keys()].filter((p) => p.startsWith('doc/pictures/') && p.endsWith('.jpg'));
const doomed = () =>
  bench.db
    .prepare('SELECT path FROM doomed')
    .all()
    .map((r) => r.path);
const put = (...hires) => {
  assert.equal(commit({ put: hires }), 'saved');
  for (const file of hires.flatMap(filesOf)) bench.files.set(`doc/${file}`, JPEG);
};
const camera = () => {
  bench.files.set('cache/camera.jpg', JPEG);
  return 'cache/camera.jpg';
};

beforeEach(() => {
  newPhone();
  open();
});

test('hires, settings and memory are there again after a restart', () => {
  put(away(1, 2), returned(NOW, 2, 1));
  changeSettings({ depositDays: 14 });
  const before = look();
  open();
  assert.deepEqual(look().hires, before.hires);
  assert.equal(look().settings.depositDays, 14);
});

test('a picture is made small, stored under a relative path, and leaves nothing in the cache', async () => {
  put(fresh(1, 2));
  assert.equal(await take(id(1), 'out', id(100), camera()), true);
  const { out } = look().hires[0].views[0];
  assert.match(out.file, /^pictures\//);
  assert.deepEqual([out.width, out.height], [1200, 1600]);
  assert.equal(out.bytes, 205);
  assert.deepEqual(pictures(), [`doc/${out.file}`]);
  assert.deepEqual(
    [...bench.files.keys()].filter((p) => p.startsWith('cache/')),
    [],
  );
  assert.deepEqual(doomed(), []);
});

test('a retake deletes the old file only after the new one is saved', async () => {
  put(fresh(1, 1));
  await take(id(1), 'out', id(100), camera());
  const [first] = pictures();
  await take(id(1), 'out', id(100), camera());
  assert.equal(pictures().length, 1);
  assert.notEqual(pictures()[0], first);
});

test('a full phone keeps the old picture and says so', async () => {
  put(fresh(1, 1));
  await take(id(1), 'out', id(100), camera());
  const [first] = pictures();
  bench.noMove = true;
  assert.equal(await take(id(1), 'out', id(100), camera()), false);
  assert.deepEqual(pictures(), [first]);
  assert.equal(`doc/${look().hires[0].views[0].out.file}`, first);
  assert.equal(bench.alerts.length, 1);

  bench.noMove = false;
  bench.room = 1;
  assert.equal(await take(id(1), 'out', id(100), camera()), false);
  assert.equal(look().hires[0].views[0].out.file, first.slice(4));
});

test('a picture whose record was never saved is removed at the next start', async () => {
  put(fresh(1, 1));
  const lost = `pictures/${id(1)}/${id(900)}.jpg`;
  commit({ doom: [lost] });
  bench.files.set(`doc/${lost}`, JPEG);
  open();
  retry();
  assert.deepEqual(pictures(), []);
  assert.deepEqual(doomed(), []);
});

test('a picture that arrives after its hire was deleted is thrown away', async () => {
  put(fresh(1, 1));
  const shot = take(id(1), 'out', id(100), camera());
  forget(id(1));
  assert.equal(await shot, false);
  assert.deepEqual(pictures(), []);
  assert.deepEqual(look().hires, []);
});

test('deleting a hire deletes its files and no others; a file that is busy is tried again', () => {
  put(away(1, 2), away(2, 1));
  bench.stuck = true;
  assert.equal(forget(id(1)), true);
  assert.equal(pictures().length, 3);
  assert.equal(doomed().length, 2);
  bench.stuck = false;
  open();
  retry();
  assert.equal(pictures().length, 1);
  assert.deepEqual(
    look().hires.map((h) => h.id),
    [id(2)],
  );
});

test('clearing the pictures of a closed hire keeps the hire', () => {
  put(returned(NOW, 1, 2));
  assert.equal(
    work(id(1), (h) => clearPictures(h, NOW)),
    true,
  );
  assert.deepEqual(pictures(), []);
  assert.equal(look().hires.length, 1);
});

test('a refused step changes nothing and explains itself', () => {
  put(away(1, 1));
  const before = look();
  assert.equal(
    work(id(1), (h) => finishBack(h, NOW)),
    false,
  );
  assert.equal(look(), before);
  assert.equal(bench.alerts[0].message, 'Match or skip every view first.');
});

test('when the database cannot write, the screen keeps showing what is saved', () => {
  put(fresh(1, 1));
  bench.room = 0;
  assert.equal(
    work(id(1), (h) => setReading(h, 'out', id(100), '12', NOW)),
    false,
  );
  assert.equal(look().hires[0].views[0].outReading, '');
  assert.equal(bench.alerts[0].title, 'Not saved');
});

test('a row that cannot be read is counted, never written over, and its pictures stay', () => {
  put(away(1, 1), away(2, 1));
  bench.db.prepare('UPDATE hires SET body = ? WHERE id = ?').run('{"thing":"half', id(1));
  open();
  retry();
  assert.equal(look().unread.length, 1);
  assert.equal(look().hires.length, 1);
  assert.equal(pictures().length, 2);
  changeSettings({ ghost: 1 });
  assert.equal(
    bench.db.prepare('SELECT body FROM hires WHERE id = ?').get(id(1)).body,
    '{"thing":"half',
  );
  assert.equal(commit({ put: [away(1, 1)] }), 'closed', 'its id is taken');
});

test('a database that does not open, or is newer than the app, is left alone', () => {
  bench.locked = true;
  open();
  assert.equal(look().phase, 'broken');
  assert.equal(commit({ put: [fresh(1, 1)] }), 'closed');
  bench.locked = false;
  bench.db.exec('PRAGMA user_version = 9');
  open();
  assert.equal(look().phase, 'newer');
});

test('settings that cannot be read fall back to the usual ones and keep nudges silent', () => {
  changeSettings({ depositDays: 14 });
  bench.db.prepare("UPDATE kept SET value = 'x' WHERE name = 'settings'").run();
  open();
  assert.equal(look().settingsLost, true);
  changeSettings({});
  assert.equal(look().settingsLost, false);
});

test('a finished return counts one task for the rating prompt', () => {
  put(allBack(away(1, 1)));
  work(id(1), (h) => finishBack(h, NOW));
  assert.equal(bench.tasks, 1);
});

test('nudges: nothing before a yes, one plan after it, and none left when the return is finished', async () => {
  const { answerNudges } = await import('../src/device/bell.ts');
  const soon = Date.now() + 5 * 86_400_000;
  put(
    allBack(away(1, 1, { outAt: Date.now(), dueAt: soon })),
    away(2, 1, { outAt: Date.now(), dueAt: soon }),
  );
  await settle();
  assert.equal(bench.bell.size, 0);
  assert.equal(bench.asked, 0);
  assert.equal(await answerNudges('yes'), true);
  assert.equal(bench.bell.size, 1);
  assert.equal([...bench.bell.values()][0].content.data.hire, id(2));
  forget(id(2));
  await settle();
  assert.equal(bench.bell.size, 0);
  assert.equal(look().memory.waiting.length, 0);
});

test('nudges: a no from the phone is a no', async () => {
  const { answerNudges } = await import('../src/device/bell.ts');
  bench.allowed = false;
  put(away(1, 1, { outAt: Date.now(), dueAt: Date.now() + 5 * 86_400_000 }));
  assert.equal(await answerNudges('yes'), false);
  assert.equal(look().memory.answer, 'no');
  assert.equal(bench.bell.size, 0);
});

test('a hire made by the form is stored', () => {
  const made = must(create(draft(), [{ id: id(100), name: 'Front', kind: 'side' }], id(1)));
  put(made);
  assert.equal(look().hires.length, 1);
  assert.equal(must(finishOut(withOut(made), NOW)).outDoneAt, NOW);
});

test('a hire that could not be read back is not saved in the first place', () => {
  put(away(1, 1));
  const before = look();
  const odd = { ...away(2, 1), outAt: -5 };
  assert.equal(commit({ put: [odd] }), 'unsound');
  assert.equal(look(), before);
  assert.equal(bench.db.prepare('SELECT count(*) AS n FROM hires').get().n, 1);
});

test('the time of a picture is the moment of the shutter, not the end of the work on it', async () => {
  put(fresh(1, 1));
  const real = Date.now;
  let clock = NOW;
  Date.now = () => clock;
  // Making the picture smaller takes a second.
  const get = () => ((clock += 1000), [3024, 4032]);
  Object.defineProperty(bench, 'camera', { configurable: true, enumerable: true, get });
  try {
    await take(id(1), 'out', id(100), camera());
  } finally {
    Date.now = real;
    delete bench.camera;
  }
  assert.equal(look().hires[0].views[0].out.at, NOW);
});

test('when nothing can be written at all, the large picture of the camera goes too', async () => {
  put(fresh(1, 1));
  bench.room = 0;
  assert.equal(await take(id(1), 'out', id(100), camera()), false);
  assert.ok(!bench.files.has('cache/camera.jpg'));
});
