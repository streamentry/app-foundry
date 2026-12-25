import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare } from '../src/core/job.ts';
import { sheetHtml, sheetRows, sheetText } from '../src/core/sheet.ts';
import { inch } from './bench.mjs';
import { fabric, job, piece } from './shop.mjs';

const chair = (over) =>
  job({
    name: 'Wing <chair> & stool',
    fabric: fabric({
      repeatV: inch(27),
      repeatH: inch(27),
      price: { minor: 4850, per: 'yard', currency: 'USD' },
    }),
    pieces: [
      piece(24, 26, { name: 'Seat', centre: true }),
      piece(26.5, 20, { name: 'Outside arm', part: 'arm', qty: 2 }),
    ],
    welt: { length: inch(180), strip: inch(1.5), bias: false },
    ...over,
  });

test('one line per piece in cutting order, with size and place', () => {
  const j = chair();
  const rows = sheetRows(j, compare(j).chosen);
  assert.deepEqual(
    rows.map((r) => r.number),
    [1, 2, 3],
  );
  const seat = rows.find((r) => r.name === 'Seat');
  assert.equal(seat.size, '24 in × 26 in');
  assert.equal(seat.start, '1/2 in');
  assert.equal(seat.left, '15 in');
  assert.match(seat.note, /motif in the middle/i);
  assert.deepEqual(
    rows
      .filter((r) => r.name.startsWith('Outside arm'))
      .map((r) => r.name)
      .sort(),
    ['Outside arm 1 of 2', 'Outside arm 2 of 2'],
  );
});

test('the text says what to order, what it costs, how to cut, and what it does not know', () => {
  const text = sheetText(chair());
  const { chosen } = compare(chair());
  assert.match(text, /^Wing <chair> & stool\n/);
  assert.match(text, /Order: \d[\d /]* yd/);
  assert.match(text, /\$48\.50 a yard/);
  assert.match(text, /1\. .+ in × .+ in, from .+ in, .+ in from the left edge/);
  assert.match(text, /Welt: 180 in/);
  assert.match(text, /not proven to be the shortest/i);
  assert.match(text, /check/i);
  assert.ok(chosen.ok);
});

test('typical sizes are called that on the sheet', () => {
  const j = chair({ pieces: [piece(24, 26, { typical: true }), piece(20, 20)] });
  assert.match(sheetText(j), /1 size is typical, not measured/i);
  assert.doesNotMatch(sheetText(chair()), /typical/i);
});

test('a job that cannot be laid has no sheet', () => {
  assert.equal(sheetText(chair({ pieces: [piece(70, 20)] })), null);
  assert.equal(
    sheetHtml(chair({ pieces: [], welt: { length: 0, strip: inch(1), bias: false } })),
    null,
  );
});

test('the PDF page: names cannot become markup, every piece is drawn and listed', () => {
  const html = sheetHtml(chair({ note: '<img src=x onerror=alert(1)>' }));
  assert.ok(!html.includes('<chair>') && !html.includes('<img'));
  assert.match(html, /Wing &lt;chair&gt; &amp; stool/);
  assert.equal(html.match(/<rect class="piece"/g).length, 3);
  assert.equal(html.match(/<tr class="row"/g).length, 3);
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/, 'nothing is fetched');
  assert.doesNotMatch(html, /NaN|undefined|null/);
});
