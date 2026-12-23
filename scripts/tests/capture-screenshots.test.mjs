import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { appleLocale, looksBlank, settle } from '../store/capture-screenshots.mjs';

const WIDTH = 60;
const HEIGHT = 100;

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, sum]);
}

/** A flat RGBA screen with a dark mark on each of the `marked` rows, written with this PNG row filter (0 to 4). */
function screen(marked, filter = 0) {
  const stride = WIDTH * 4;
  const rows = Array.from({ length: HEIGHT }, (_, y) => {
    const row = Buffer.alloc(stride, 240);
    if (marked.includes(y)) row.fill(10, 80, 120);
    return row;
  });
  const predicted = (y, i) => {
    const [a, b, c] = [
      i >= 4 ? rows[y][i - 4] : 0,
      y > 0 ? rows[y - 1][i] : 0,
      i >= 4 && y > 0 ? rows[y - 1][i - 4] : 0,
    ];
    const p = a + b - c;
    const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
    return [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
  };
  const raw = rows.map((row, y) => Buffer.from([filter, ...row.map((v, i) => v - predicted(y, i))]));
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(raw))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const BARS = [3, 4, 97];
const BLANK = screen(BARS);
const DRAWN = screen([...BARS, 50]);
const frames = (...list) => () => (list.length > 1 ? list.shift() : list[0]);
const now = async () => {};

test('a screen with only the status bar and the home bar is blank', () => {
  for (const filter of [0, 1, 2, 3, 4]) {
    assert.equal(looksBlank(screen(BARS, filter)), true, `filter ${filter}`);
    assert.equal(looksBlank(screen([...BARS, 50], filter)), false, `filter ${filter}`);
  }
});

test('a capture is kept once two in a row are the same', async () => {
  assert.deepEqual(await settle(frames(screen([20]), screen([30]), DRAWN), now), { state: 'settled', png: DRAWN });
});

test('an app that draws late still gets the time to settle', async () => {
  const blank = Array(12).fill(BLANK);
  assert.deepEqual(await settle(frames(...blank, screen([20]), screen([30]), DRAWN), now), { state: 'settled', png: DRAWN });
});

test('a screen that never holds still is kept with a warning', async () => {
  let row = 15;
  const { state, png } = await settle(() => screen([(row += 1)]), now);
  assert.equal(state, 'moving');
  assert.equal(looksBlank(png), false);
});

test('a screen that stays blank gives no picture', async () => {
  assert.deepEqual(await settle(frames(BLANK), now), { state: 'blank', png: null });
});

test('a language gets the region most of its speakers live in', () => {
  assert.equal(appleLocale('pt-BR'), 'pt_BR');
  assert.equal(appleLocale('ja'), 'ja_JP');
});
