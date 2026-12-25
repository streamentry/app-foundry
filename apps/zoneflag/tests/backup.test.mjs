import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lawn, part, picture, TODAY } from './support/lawn.mjs';
import { finishSeason, setSeasonDate, tick } from '../src/yard/season.ts';
import { logRepair, savePart } from '../src/yard/change.ts';
import { checkYard } from '../src/yard/check.ts';
import { openBackup, packBackup, picturesOf } from '../src/keep/backup.ts';
import { crc32, joinBytes, readZip, zipChunks } from '../src/keep/zip.ts';
import { checkSettings, DEFAULT_SETTINGS } from '../src/settings.ts';

const bytes = (text) => new TextEncoder().encode(text);
const jpeg = (fill, size = 400) => {
  const b = new Uint8Array(size).fill(fill);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  b.set([0xff, 0xd9], size - 2);
  return b;
};
const full = () => {
  let y = savePart(
    lawn(),
    part('p2', { part: 'shutoff', photo: picture('beef0001-lid.jpg', 900, 1200) }),
  );
  y = setSeasonDate(y, 'winterize', '2027-10-20');
  y = tick(y, 'startup', 'water-on');
  return logRepair(
    y,
    {
      id: 'r1',
      on: TODAY,
      about: { kind: 'head', id: 'h1' },
      did: 'Neue Düse 🌱',
      part: 'a"b,c',
      cost: 5,
    },
    false,
  );
};
const photos = () =>
  new Map([
    ['a1b2c3d4-front.jpg', jpeg(1)],
    ['beef0001-lid.jpg', jpeg(2, 70_000)],
  ]);
const settings = { ...DEFAULT_SETTINGS, system: 'meters', hour: 9 };
const packed = (y = full(), pics = photos()) =>
  joinBytes(packBackup(y, settings, pics, 1_800_000_000_000));
const why = (r) => (r.ok ? 'opened' : r.why);

test('the check sum is the usual one', () => {
  assert.equal(crc32(bytes('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('a backup gives back every flag, tape, repair, date, setting and picture', () => {
  const y = full();
  const r = openBackup(packed(y));
  assert.equal(r.ok, true);
  assert.deepEqual(r.yard, y);
  assert.deepEqual(r.settings, settings);
  assert.equal(r.madeAt, 1_800_000_000_000);
  assert.deepEqual([...r.pictures.keys()].sort(), picturesOf(y).sort());
  assert.deepEqual(Buffer.from(r.pictures.get('beef0001-lid.jpg')), Buffer.from(jpeg(2, 70_000)));
});

test('any computer can open the file: the system unzip agrees with every byte', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zoneflag-'));
  try {
    const file = join(dir, 'b.zip');
    writeFileSync(file, packed());
    execFileSync('unzip', ['-tq', file]);
    execFileSync('unzip', ['-q', file, '-d', dir]);
    assert.deepEqual(readFileSync(join(dir, 'pictures/a1b2c3d4-front.jpg')), Buffer.from(jpeg(1)));
    assert.equal(JSON.parse(readFileSync(join(dir, 'zoneflag.json'), 'utf8')).app, 'zoneflag');
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('one changed byte anywhere, or a cut-off end, is never accepted as a good backup', () => {
  const good = packed(full(), new Map([...photos()].map(([k]) => [k, jpeg(3, 60)])));
  const step = Math.max(1, Math.floor(good.length / 1500));
  for (let i = 0; i < good.length; i += step) {
    const bad = Uint8Array.from(good);
    bad[i] ^= 0x41;
    const r = openBackup(bad);
    if (r.ok) assert.deepEqual([r.yard, r.settings], [full(), settings], `byte ${i}`);
  }
  for (const end of [0, 1, 21, 22, 100, good.length - 1])
    assert.equal(openBackup(good.slice(0, end)).ok, false, `cut at ${end}`);
});

const box = (json, pics = photos()) =>
  joinBytes(
    zipChunks([
      {
        name: 'zoneflag.json',
        bytes: bytes(typeof json === 'string' ? json : JSON.stringify(json)),
      },
      ...[...pics].map(([f, b]) => ({ name: `pictures/${f}`, bytes: b })),
    ]),
  );
const sheet = (over = {}) => ({
  app: 'zoneflag',
  version: 1,
  madeAt: 5,
  settings,
  yard: full(),
  ...over,
});

test('files that are not ours, newer, or wrong inside are refused with the right reason', () => {
  assert.equal(why(openBackup(bytes('hello'))), 'not_ours');
  assert.equal(why(openBackup(new Uint8Array(0))), 'not_ours');
  assert.equal(
    why(openBackup(joinBytes(zipChunks([{ name: 'x', bytes: bytes('y') }])))),
    'not_ours',
  );
  assert.equal(why(openBackup(box(sheet({ app: 'crateback' })))), 'not_ours');
  assert.equal(why(openBackup(box(sheet({ version: 2 })))), 'newer');
  assert.equal(why(openBackup(box(sheet({ version: '1' })))), 'damaged');
  assert.equal(why(openBackup(box('{"app":"zoneflag","version":1'))), 'damaged');
  assert.equal(why(openBackup(box(sheet({ extra: 1 })))), 'damaged');
  assert.equal(why(openBackup(box(sheet({ settings: { ...settings, hour: 3 } })))), 'damaged');
  assert.equal(why(openBackup(box(sheet()))), 'opened');
});

test('pictures must be exactly those the yard names, and must be pictures', () => {
  const one = photos();
  one.delete('beef0001-lid.jpg');
  assert.equal(why(openBackup(box(sheet(), one))), 'damaged');
  assert.equal(
    why(openBackup(box(sheet(), new Map([...photos(), ['cafe0002-x.jpg', jpeg(1)]])))),
    'damaged',
  );
  const text = new Map([...photos(), ['beef0001-lid.jpg', bytes('<svg onload=alert(1)>')]]);
  assert.equal(why(openBackup(box(sheet(), text))), 'damaged');
});

test('a name that leaves the picture folder is refused', () => {
  for (const file of ['../../evil.jpg', '/etc/x.jpg', 'a/b.jpg', 'A.JPG', 'x.png', '....jpg']) {
    const y = full();
    const bad = { ...y, views: [{ ...y.views[0], picture: picture(file) }, y.views[1]] };
    assert.equal(checkYard(bad), null, file);
  }
});

test('a zip with a doubled or a packed entry is refused', () => {
  const twice = joinBytes(
    zipChunks([
      { name: 'zoneflag.json', bytes: bytes('{}') },
      { name: 'zoneflag.json', bytes: bytes('{"a":1}') },
    ]),
  );
  assert.deepEqual(readZip(twice), { ok: false, why: 'damaged' });
  const dir = mkdtempSync(join(tmpdir(), 'zoneflag-'));
  try {
    writeFileSync(join(dir, 'zoneflag.json'), JSON.stringify(sheet()));
    execFileSync('zip', ['-q', 'again.zip', 'zoneflag.json'], { cwd: dir });
    const again = new Uint8Array(readFileSync(join(dir, 'again.zip')));
    assert.equal(why(openBackup(again)), 'packed_again');
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('one wrong value anywhere in the yard refuses the whole yard', () => {
  const y = JSON.parse(JSON.stringify(full()));
  const breaks = [
    (c) => (c.heads[0].at.u = 10_001),
    (c) => (c.heads[0].at.u = 1.5),
    (c) => (c.heads[0].at.view = 'nope'),
    (c) => (c.heads[0].station = 'nope'),
    (c) => (c.heads[0].head = 'laser'),
    (c) => (c.heads[1].id = c.heads[0].id),
    (c) => (c.heads[0].extra = 1),
    (c) => delete c.heads[0].note,
    (c) => (c.stations[1].no = 1),
    (c) => c.stations.reverse(),
    (c) => (c.stations[0].name = ' x'),
    (c) => (c.stations[0].name = 'x'.repeat(41)),
    (c) => (c.stations[0].walkedOn = '2027-02-30'),
    (c) => (c.parts[0].first.length = 0),
    (c) => (c.parts[0].first.length = '80'),
    (c) => (c.parts[0].serves = ['s1', 's1']),
    (c) => (c.parts[0].trouble = { what: 'tilted', since: '2027-01-01', note: '' }),
    (c) => (c.repairs[0].cost = -1),
    (c) => (c.repairs[0].about.id = 'nope'),
    (c) => (c.season.startup.ticked = ['water-on', 'water-on']),
    (c) => (c.season.startup.ticked = ['nope']),
    (c) => delete c.season.winterize,
    (c) => (c.views = {}),
    (c) => (c.parts[1].photo.file = c.views[0].picture.file),
  ];
  assert.notEqual(checkYard(y), null);
  breaks.forEach((spoil, i) => {
    const c = structuredClone(y);
    spoil(c);
    assert.equal(checkYard(c), null, `break ${i}`);
  });
  for (const odd of [null, [], 'x', 5, undefined, { __proto__: y }])
    assert.equal(checkYard(odd), null);
});

test('settings are taken whole or not at all', () => {
  assert.deepEqual(checkSettings(JSON.parse(JSON.stringify(settings))), settings);
  for (const bad of [
    null,
    {},
    { ...settings, hour: 21 },
    { ...settings, hour: 9.5 },
    { ...settings, system: 'yards' },
    { ...settings, nudges: { ...settings.nudges, bare: 1 } },
    { ...settings, more: true },
  ])
    assert.equal(checkSettings(bad), null);
});

test('a finished season list is empty for the next year and keeps its day', () => {
  let y = tick(setSeasonDate(lawn(), 'startup', TODAY), 'startup', 'walk');
  y = tick(tick(y, 'startup', 'clock'), 'startup', 'walk');
  assert.deepEqual(y.season.startup.ticked, ['clock']);
  assert.equal(tick(y, 'startup', 'nope'), y);
  y = finishSeason(y, 'startup', TODAY);
  assert.deepEqual(y.season.startup, { date: null, ticked: [], finishedOn: TODAY });
  assert.throws(() => setSeasonDate(y, 'startup', '2027-13-01'));
});
