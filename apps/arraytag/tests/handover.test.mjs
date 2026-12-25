import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jobCsv } from '../src/model/csv.ts';
import { jobPaper } from '../src/model/paper.ts';
import { jobText } from '../src/model/summary.ts';
import { findSerial } from '../src/model/find.ts';
import { keepGear, noteSpot, swapModule, wire } from '../src/model/job.ts';
import { at, batch, mapped, must, NOW, put, roof, string, TODAY } from './kit.mjs';

/** A plain CSV reader, written for this test only. */
function read(csv) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const c = csv[i];
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') ((cell += '"'), (i += 1));
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (rows.at(-1).push(cell), (cell = ''));
    else if (c === '\r') continue;
    else if (c === '\n') (rows.at(-1).push(cell), rows.push([]), (cell = ''));
    else cell += c;
  }
  if (cell !== '' || rows.at(-1).length > 0) rows.at(-1).push(cell);
  return rows.filter((r) => r.length > 0);
}
const table = (job) => {
  const [head, ...rows] = read(jobCsv(job));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const swapped = (job, fresh = batch(90)) =>
  must(swapModule(job, 'S', at(0, 0), { fresh, reason: 'claim', day: TODAY, note: 'hail' }, NOW));

test('the CSV has a row for each module, by string and position, then the rest', () => {
  let job = string(mapped('xxx'), 'A');
  for (const c of [2, 1]) job = must(wire(job, 'A', `S/0/${c}`, NOW));
  const rows = table(job);
  assert.deepEqual(
    rows.map((r) => [r.Type, r.Face, r.Row, r.Column, r.String, r.Position, r.Serial]),
    [
      ['Module', 'South', '1', '3', 'A', '1', batch(3)],
      ['Module', 'South', '1', '2', 'A', '2', batch(2)],
      ['Module', 'South', '1', '1', '', '', batch(1)],
    ],
  );
});

test('replaced modules and equipment are in the CSV too', () => {
  let job = swapped(mapped('xx'));
  job = must(
    keepGear(job, { id: 'g', kind: 'battery', make: 'Acme', model: 'B1', serial: 'b-1' }, NOW),
  );
  const rows = table(job);
  const old = rows.find((r) => r.Type === 'Replaced');
  assert.deepEqual(
    [old.Serial, old.Day, old.Reason, old.Note],
    [batch(1), TODAY, 'Warranty claim', 'hail'],
  );
  assert.deepEqual(rows.find((r) => r.Type === 'Battery').Make, 'Acme');
});

test('nothing in the CSV is run as a formula, and quotes, commas and lines survive', () => {
  const nasty = ['=HYPERLINK("http://x")', '+1', '-1', '@SUM(A1)', '\t=1', '\n=1', ' =1', '＝1'];
  for (const note of nasty) {
    const got = table(must(noteSpot(roof('x'), 'S', at(0, 0), note, NOW)))[0].Note;
    assert.equal(got, `'${note}`);
  }
  const plain = 'clamp, "tight"\nsecond line';
  assert.equal(table(must(noteSpot(roof('x'), 'S', at(0, 0), plain, NOW)))[0].Note, plain);
});

test('a serial that a spreadsheet would turn into another number stays text', () => {
  for (const serial of ['20231100451234567', '00045123', '1234E5678', '12-24', '3/4/2026'])
    assert.equal(table(put(roof('x'), 0, 0, serial))[0].Serial, `'${serial}`);
  for (const serial of ['JKM240001', '12345678', 'LR5-54'])
    assert.equal(table(put(roof('x'), 0, 0, serial))[0].Serial, serial);
});

test('the PDF page escapes what people typed', () => {
  let job = { ...mapped('xx'), name: '<script>alert(1)</script>', note: 'a & b "c"' };
  job = must(noteSpot(job, 'S', at(0, 0), '<img src=x>', NOW));
  const html = jobPaper(job, { company: '<b>Acme</b>', today: TODAY });
  assert.doesNotMatch(html, /<script|<img|<b>Acme/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /a &amp; b &quot;c&quot;/);
});

test('the PDF page draws each face with gaps, tails and string positions, and lists full serials', () => {
  let job = string(swapped(mapped('x.x')), 'A');
  job = must(wire(job, 'A', 'S/0/2', NOW));
  const html = jobPaper(job, { company: '', today: TODAY });
  assert.match(html, /South/);
  assert.match(html, /A1/);
  assert.ok(html.includes(batch(2)) && html.includes(batch(90)) && html.includes(batch(1)));
  assert.equal(html.match(/class="none"/g).length, 1);
  assert.match(html, /25 Dec 2026/);
  assert.match(html, /Warranty claim/);
});

test('a map with open points says so on the page and in the text', () => {
  const open = put(roof('xxx'), 0, 0, 'JKM240001');
  assert.match(jobPaper(open, { company: '', today: TODAY }), /2 places without a serial/);
  assert.match(jobText(open), /1 of 3 modules mapped/);
  assert.match(jobText(open), /2 places without a serial/);
  assert.doesNotMatch(jobPaper(mapped('xx'), { company: '', today: TODAY }), /Still open/);
});

test('a serial is found by its last signs, over all jobs, and by what was replaced', () => {
  const jobs = [swapped(mapped('xx')), { ...mapped('xx', 500), id: 'job2', name: 'Second' }];
  const hits = (q) => findSerial(jobs, q).map((h) => `${h.jobId}:${h.key}${h.swap ? ':old' : ''}`);
  assert.deepEqual(hits('0501'), ['job2:S/0/1']);
  assert.deepEqual(hits('jkm24 0000 001'), ['job1:S/0/0:old']);
  assert.deepEqual(hits(batch(90)), ['job1:S/0/0']);
  assert.deepEqual(hits('01'), [], 'too short to mean anything');
  assert.equal(hits('JKM24').length, 5);
});

test('an ending counts for more than a middle', () => {
  let job = put(put(roof('xx'), 0, 0, 'A5010000'), 0, 1, 'A0000501');
  assert.deepEqual(
    findSerial([job], '501').map((h) => h.key),
    ['S/0/1', 'S/0/0'],
  );
});
