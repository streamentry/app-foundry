import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  BOX_FAULTS,
  HEAD,
  indexOf,
  MOST_INDEX,
  readIndex,
  readTail,
  refile,
  TAIL_BYTES,
  tailOf,
} from '../src/core/box.ts';
import { inspectHire, inspectHires } from '../src/core/check.ts';
import { clearPictures, setChanged, settle } from '../src/core/hire.ts';
import { filesOf } from '../src/core/pairs.ts';
import { inspectSettings, USUAL } from '../src/core/settings.ts';
import { away, fresh, id, must, NOW, returned, skipAll, withOut } from './support/hires.mjs';

const sha = 'a'.repeat(64);
const hires = () => [
  returned(NOW, 1, 2, { deposit: { minor: 5000, mark: '$', places: 2 } }),
  away(2, 1),
  fresh(3, 2),
];
const pack = (list, over = {}) => {
  const pictures = list.flatMap(filesOf).map((file) => ({ file, bytes: 300_000, sha }));
  const text = new TextDecoder().decode(
    indexOf({ savedAt: NOW, settings: USUAL, hires: list, pictures }),
  );
  return JSON.stringify({ ...JSON.parse(text), ...over });
};
const sizeOf = (text) =>
  HEAD.length + 300_000 * JSON.parse(text).pictures.length + Buffer.byteLength(text) + TAIL_BYTES;
const open = (text, size = sizeOf(text)) => readIndex(text, size);

test('a backup index comes back as it went in, with the place of every picture', () => {
  const list = hires();
  const text = pack(list);
  const read = open(text);
  assert.equal(read.ok, true);
  assert.deepEqual(read.box.hires, list);
  assert.deepEqual(read.box.settings, USUAL);
  assert.equal(read.box.pictures[0].offset, HEAD.length);
  assert.equal(read.box.pictures[1].offset, HEAD.length + 300_000);
});

test('the tail names the length and the checksum of the index, and anything else is refused', () => {
  const index = new TextEncoder().encode('{"a":1}');
  const digest = new Uint8Array(createHash('sha256').update(index).digest());
  const tail = tailOf(index.length, digest);
  assert.equal(tail.length, TAIL_BYTES);
  assert.deepEqual(readTail(tail), { length: 7, sha: Buffer.from(digest).toString('hex') });
  assert.equal(readTail(tail.slice(1)), null);
  assert.equal(readTail(new Uint8Array(TAIL_BYTES)), null);
  const long = tail.slice();
  long.set(new TextEncoder().encode('99999999'), 8);
  assert.equal(readTail(long), null, `an index above ${MOST_INDEX} bytes`);
});

test('a damaged, foreign or newer index is refused as a whole', () => {
  const good = pack(hires());
  const change = (work) => {
    const value = JSON.parse(good);
    work(value);
    return JSON.stringify(value);
  };
  const whyNot = (text, size) => {
    const read = open(text, size);
    return read.ok ? 'ok' : read.why;
  };
  assert.equal(readIndex('{', 100).why, 'damaged');
  assert.equal(whyNot(change((v) => (v.app = 'other'))), 'not-ours');
  assert.equal(whyNot(change((v) => (v.format = 2))), 'newer');
  assert.equal(whyNot(good, sizeOf(good) - 1), 'damaged');
  const broken = [
    (v) => v.pictures.pop(),
    (v) => (v.pictures[0].file = v.pictures[1].file),
    (v) => (v.pictures[0].file = '../../settings.db'),
    (v) => (v.pictures[0].bytes = -1),
    (v) => (v.pictures[0].bytes = 1.5),
    (v) => (v.pictures[0].bytes = 900_000_000),
    (v) => (v.pictures[0].sha = 'zz'),
    (v) => (v.hires[0].views[0].out.file = '../../../etc/passwd'),
    (v) => (v.hires[0].views[0].out.file = v.hires[1].views[0].out.file),
    (v) => (v.hires[1].id = v.hires[0].id),
    (v) => (v.hires[0].views[1].id = v.hires[0].views[0].id),
    (v) => (v.hires[0].thing = ''),
    (v) => (v.hires[0].thing = 7),
    (v) => (v.hires[0].views = []),
    (v) => (v.hires[0].views[0].kind = 'x'),
    (v) => (v.hires[0].outAt = '2026'),
    (v) => (v.hires[0].outAt = 1e300),
    (v) => (v.hires[0].deposit.minor = 0.5),
    (v) => (v.hires[0].settled = { kind: 'refunded', minor: 5001, at: 1 }),
    (v) => (v.hires[0].views[0].back = null),
    (v) => (v.hires[2].backAt = 5),
    (v) => (v.hires = {}),
    (v) => (v.settings.hour = 3),
    (v) => (v.savedAt = null),
  ];
  for (const work of broken) assert.equal(whyNot(change(work)), 'damaged', work.toString());
  assert.deepEqual(Object.keys(BOX_FAULTS).sort(), [
    'damaged',
    'newer',
    'no-room',
    'not-ours',
    'unread',
  ]);
});

test('records are checked against the rules of a hire, not only their shape', () => {
  const settled = must(settle(hires()[0], { kind: 'kept', at: NOW }));
  const sound = [
    ...hires(),
    settled,
    skipAll(away(4, 2)),
    must(clearPictures(returned(NOW, 5, 1), NOW)),
  ];
  for (const h of sound) assert.deepEqual(inspectHire(JSON.parse(JSON.stringify(h))), h);
  const bad = (h, work) => {
    const copy = JSON.parse(JSON.stringify(h));
    work(copy);
    assert.equal(inspectHire(copy), null, work.toString());
  };
  bad(away(1, 1), (h) => {
    h.outDoneAt = null;
    h.views[0].skip = { reason: 'dark', note: '' };
  });
  bad(away(1, 1), (h) => (h.views[0].changed = 'no back picture'));
  bad(away(1, 1), (h) => (h.settled = { kind: 'kept', at: 1 }));
  bad(returned(), (h) => (h.clearedAt = 5));
  bad(skipAll(away(1, 1)), (h) => (h.views[0].skip = { reason: 'other', note: '' }));
  bad(fresh(), (h) => (h.id = '../x'));
  bad(fresh(), (h) => (h.views[1].name = ' v1'));
  assert.equal(inspectHires([away(1, 1), away(1, 1)]), null);
  assert.equal(inspectHire(null), null);
  assert.equal(inspectHire([]), null);
});

test('unknown fields do not come in with a backup', () => {
  const h = { ...away(1, 1), extra: 'x', __proto__: { y: 1 } };
  assert.equal('extra' in inspectHire(h), false);
});

test('restored pictures get new names, so nothing on the phone is written over', () => {
  const list = [must(setChanged(returned(NOW, 1, 1), id(100), 'x')), withOut(fresh(2, 1))];
  let n = 7000;
  const { hires: moved, names } = refile(list, () => id((n += 1)));
  const before = list.flatMap(filesOf);
  const after = moved.flatMap(filesOf);
  assert.equal(names.size, 3);
  assert.deepEqual(
    before.map((f) => names.get(f)),
    after,
  );
  assert.equal(new Set([...before, ...after]).size, 6);
  for (const h of moved) assert.deepEqual(inspectHire(h), h);
});

test('settings are taken whole or not at all', () => {
  assert.deepEqual(inspectSettings(JSON.parse(JSON.stringify(USUAL))), USUAL);
  for (const bad of [
    null,
    {},
    { ...USUAL, depositDays: 5 },
    { ...USUAL, ghost: 9 },
    { ...USUAL, nudges: { due: 1 } },
    { ...USUAL, coin: { mark: '', places: 1 } },
    { ...USUAL, hour: 21 },
  ])
    assert.equal(inspectSettings(bad), null);
});
