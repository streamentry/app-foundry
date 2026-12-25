import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge, newSighting, readLabel, sameLabel } from '../src/model/label.ts';
import { at, batch, mapped, put, roof } from './kit.mjs';

const serial = (raw, type) => {
  const r = readLabel(raw, type);
  return r.ok ? r.serial : r.why;
};

test('a label is tidied: spaces, line ends, invisible marks, wide letters, small letters', () => {
  assert.equal(serial('  jkm24 0000 001\r\n'), 'JKM240000001');
  assert.equal(serial('\u200BJKM24\u00A00001'), 'JKM240001');
  assert.equal(serial('ＪＫＭ２４０００１'), 'JKM240001');
  assert.equal(serial('LR5-54/HPH.0042_A'), 'LR5-54/HPH.0042_A');
});

test('what cannot be a serial is refused with its reason', () => {
  assert.equal(serial('  '), 'blank');
  assert.equal(serial('A12'), 'short');
  assert.equal(serial('A'.repeat(41)), 'long');
  assert.equal(serial('JKM24;400W;IEC'), 'marks');
  assert.equal(serial('https://example.com/module'), 'link');
  assert.equal(serial('www.example.com/m/12345'), 'link');
  for (const type of ['ean13', 'ean8', 'upc_a', 'upc_e'])
    assert.equal(serial('4006381333931', type), 'product');
  assert.equal(serial('4006381333931', 'code128'), '4006381333931');
});

test('a serial inside a link or a GS1 label is taken out of it', () => {
  assert.equal(serial('https://maker.example/p?sn=jkm240001&w=400', 'qr'), 'JKM240001');
  assert.equal(serial('https://id.example/01/04006381333931/21/JKM240001', 'qr'), 'JKM240001');
  assert.equal(serial('https://maker.example/p?sn=%E0%A4%A', 'qr'), 'link');
  assert.equal(serial('\x1d010400638133393121JKM240001\x1d11240101', 'datamatrix'), 'JKM240001');
  assert.equal(serial(']d2010400638133393121JKM240001', 'datamatrix'), 'JKM240001');
});

test('a serial already anywhere in the job is held back and says where it is', () => {
  let job = put(roof('xxx xxx'), 0, 2, 'JKM240001');
  assert.deepEqual(judge(job, 'S', at(1, 1), 'jkm24 0001'), {
    kind: 'ask',
    serial: 'JKM240001',
    why: { kind: 'twin', key: 'S/0/2' },
  });
  assert.equal(judge(job, 'S', at(0, 2), 'JKM240001').kind, 'take', 'its own place is no repeat');
  assert.equal(judge(job, 'S', at(1, 1), 'JKM240002').kind, 'take');
});

test('a serial unlike its neighbours is held back', () => {
  const job = mapped('xxxxx');
  const face = (raw) => judge(job, 'S', at(0, 0), raw);
  assert.equal(face(batch(99)).kind, 'take');
  assert.deepEqual(face('JKM2400099').why, { kind: 'odd', odd: { kind: 'length', want: 12 } });
  assert.deepEqual(face('LRX240000099').why, { kind: 'odd', odd: { kind: 'start', want: 'JKM' } });
  assert.deepEqual(face('JKM24O000099').why, {
    kind: 'odd',
    odd: { kind: 'sign', at: 6, want: 'digit' },
  });
});

test('one label in front of the camera is one label, however often it is seen', () => {
  const seen = newSighting();
  assert.equal(sameLabel(seen, 'A1234', 0), false);
  assert.equal(sameLabel(seen, 'A1234', 30), true);
  for (let t = 60; t <= 60_000; t += 30) sameLabel(seen, 'A1234', t);
  assert.equal(sameLabel(seen, 'A1234', 60_030), true, 'also after a long look');
  assert.equal(sameLabel(seen, 'B1234', 60_100), false);
  assert.equal(
    sameLabel(seen, 'A1234', 60_200),
    true,
    'two labels in one picture do not alternate',
  );
  assert.equal(sameLabel(seen, 'A1234', 70_000), false, 'seen again later on purpose');
});
