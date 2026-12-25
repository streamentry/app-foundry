/** Found by the independent review of 2026-12-25. Every test here was seen failing before its fix. */
import assert from 'node:assert/strict';
import { createRequire, register } from 'node:module';
import { afterEach, test } from 'node:test';
import { FIRST_PREFS } from '../src/model/prefs.ts';
import { NO_MEMORY, visit } from '../src/model/memory.ts';
import { planNudges } from '../src/model/nudge.ts';
import { checkJob } from '../src/model/checks.ts';
import { jobCsv } from '../src/model/csv.ts';
import { jobPaper } from '../src/model/paper.ts';
import { readJob } from '../src/model/valid.ts';
import { doubtLine } from '../src/model/words.ts';
import * as B from '../src/model/bundle.ts';
import * as J from '../src/model/job.ts';
import * as L from '../src/model/label.ts';
import { sampleJob } from '../src/model/sample.ts';
import { at, batch, mapped, must, NOW, put, roof, string, TODAY } from './kit.mjs';

register('./support/redirect.mjs', import.meta.url);
const { device } = await import('./support/device.mjs');
const roofs = await import('../src/keep/roofs.ts');
const keep = await import('../src/keep/change.ts');
const { giveBackup } = await import('../src/phone/files.ts');

const HOME = process.env.TZ;
afterEach(() => {
  if (HOME === undefined) delete process.env.TZ;
  else process.env.TZ = HOME;
});
const copy = (v) => JSON.parse(JSON.stringify(v));

test('pressing Place on the offered beginning alone lands nothing', () => {
  const job = put(put(roof('xxxx'), 0, 0, 'TS440001'), 0, 1, 'TS440002');
  const press = (typed) => L.judgeTyped(job, 'S', at(0, 2), typed, 'TS44000');
  assert.deepEqual(press(null), { kind: 'ask', serial: 'TS44000', why: { kind: 'stem' } });
  assert.equal(press('ts44 000').kind, 'ask', 'typed again by hand it is still only the beginning');
  assert.deepEqual(press('TS440003'), { kind: 'take', serial: 'TS440003' });
  assert.equal(L.judgeTyped(job, 'S', at(0, 2), null, '').why, 'blank');
  assert.match(doubtLine(job, { kind: 'stem' }), /beginning/);
});

test('the same label scanned again later is met again, so that a module scanned twice is named', () => {
  const seen = L.newSighting();
  assert.equal(L.sameLabel(seen, 'A1234', 0), false);
  for (let t = 30; t < 20_000; t += 30) assert.equal(L.sameLabel(seen, 'A1234', t), true);
  assert.equal(L.sameLabel(seen, 'A1234', 30_000), false);
});

test('a label that stays in the picture while a question is open is not asked about again', () => {
  const seen = L.newSighting();
  assert.equal(L.sameLabel(seen, 'A1234', 0), false);
  for (let t = 30; t < 10_000; t += 30) L.stillThere(seen, 'A1234', t);
  L.stillThere(seen, 'NEW99', 9_990);
  assert.equal(L.sameLabel(seen, 'A1234', 10_020), true);
  assert.equal(L.sameLabel(seen, 'NEW99', 10_050), false, 'one that came meanwhile is still read');
});

test('whatever is taken as a serial can be read back, or the whole job is lost at the next start', () => {
  for (const raw of ['https://maker.example/p?sn=www.12345', 'w ww.12345', '\u200Bwww.12345'])
    assert.equal(L.readLabel(raw).why, 'link', raw);
});

test('a serial that is on another job is held back, but not one from the sample or one taken off', () => {
  const other = { ...mapped('xx'), id: 'job2', name: 'Harbor 9' };
  const verdict = (others, raw = batch(2)) =>
    L.judge(roof('xx'), 'S', at(0, 0), raw, undefined, others);
  assert.deepEqual(verdict([other]).why, { kind: 'elsewhere', job: 'Harbor 9' });
  assert.equal(doubtLine(other, verdict([other]).why), 'Already on the job Harbor 9.');
  assert.equal(verdict([{ ...other, sample: true }]).kind, 'take');
  assert.equal(verdict([{ ...other, id: 'job1' }]).kind, 'take', 'the job itself is no other one');
  const how = { fresh: batch(50), reason: 'fault', day: TODAY, note: '' };
  assert.equal(verdict([must(J.swapModule(other, 'S', at(0, 1), how, NOW))]).kind, 'take');
});

test('five modules of a second make are a batch of their own, not five mistakes', () => {
  let job = mapped('x'.repeat(24));
  for (const n of [0, 1, 2, 3, 4]) job = put(job, 0, 19 + n, `LRX77${2000 + n}`);
  assert.deepEqual(checkJob(job), []);
  assert.equal(checkJob(put(job, 0, 23, batch(24))).length, 4, 'four are too few to be sure');
  assert.equal(checkJob(put(mapped('x'.repeat(24)), 0, 3, 'JKM240O00004')).length, 1);
});

test('a second make with letters where the first has digits is not odd once it is a batch', () => {
  let job = mapped(['x'.repeat(30), 'x'.repeat(30)].join(' '));
  for (const n of [0, 1, 2, 3, 4]) job = put(job, 1, 25 + n, `LRXABC00${2000 + n}`);
  assert.deepEqual(checkJob(job), []);
});

test('one module cannot get onto two strings by writing its place in another way', () => {
  const job = string(string(mapped('xx'), 'A'), 'B');
  const v = copy(must(J.wire(job, 'A', 'S/0/1', NOW)));
  v.strands[1].path = ['S/00/1'];
  assert.equal(readJob(v).why, 'link');
});

test('a time that no calendar has is refused, before it silences every reminder', () => {
  for (const field of ['madeAt', 'changedAt', 'sentAt'])
    assert.equal(readJob({ ...copy(roof('x')), [field]: 1e21 }).why, 'shape', field);
  const file = JSON.parse(B.writeBundle([roof('x')], FIRST_PREFS, NOW).text);
  for (const madeAt of [1e21, -1])
    assert.equal(B.readBundle(JSON.stringify({ ...file, madeAt })).why, 'shape');
});

test('making a face smaller says how many wired places go with it', () => {
  let job = string(roof('xxx xxx'), 'A');
  for (const k of ['S/0/0', 'S/1/0', 'S/1/1']) job = must(J.wire(job, 'A', k, NOW));
  assert.equal(J.wiredBeyond(job, 'S', 1, 3), 2);
  assert.equal(J.wiredBeyond(job, 'S', 2, 1), 1);
  assert.equal(J.wiredBeyond(job, 'S', 3, 4), 0);
});

test('string A1 at position 2 and string A at position 12 do not look alike on the map', () => {
  let job = string(roof('xxxxxxxxxxxx xx..........'), 'A');
  for (let c = 0; c < 12; c += 1) job = must(J.wire(job, 'A', `S/0/${c}`, NOW));
  job = string(job, 'B', null, 'A1');
  for (const c of [0, 1]) job = must(J.wire(job, 'B', `S/1/${c}`, NOW));
  const html = jobPaper(job, { company: '', today: TODAY });
  assert.equal(html.match(/<b>A12<\/b>/g).length, 1);
  assert.match(html, /<b>A1\.2<\/b>/);
});

test('a label with a month or a time in it stays text in the CSV', () => {
  for (const label of ['MAR1', 'DEC-24', '10:30', 'SEP2', '12.'])
    assert.match(
      jobCsv(must(J.wire(string(roof('x'), 'A', null, label), 'A', 'S/0/0', NOW))),
      /,'/,
    );
  const named = (name) => jobCsv(must(J.editFace(roof('x'), 'S', { name }, NOW)));
  assert.match(named('1-2'), /,'1-2,/);
  assert.doesNotMatch(named('March side'), /'/);
});

test('a job full of strings says so, not that a name is missing', () => {
  let job = roof('x');
  for (let n = 0; n < 26; n += 1) job = string(job, `s${n}`, null, J.freeLabel(job));
  const more = J.addStrand(job, { id: 'x', label: J.freeLabel(job), planned: null }, NOW);
  assert.equal(more.why, 'full');
});

test('a reminder that came at its hour in another time zone is history, and its line is not said again', () => {
  process.env.TZ = 'America/Los_Angeles';
  const now = Date.UTC(2026, 5, 1, 18);
  const job = { ...put(roof('xx'), 0, 0, batch(1)), changedAt: now, madeAt: now };
  const jobs = [job, { ...job, id: 'job2' }];
  const begun = visit({ ...NO_MEMORY, answer: 'yes' }, now);
  const ask = (memory, moment) =>
    planNudges({ jobs, prefs: FIRST_PREFS, memory, now: moment, allowed: true });
  const waiting = ask(begun, now);
  // It showed at 17:00 on a clock in Tokyo. The app is opened ten minutes later.
  process.env.TZ = 'Asia/Tokyo';
  const [y, m, d] = waiting[0].day.split('-').map(Number);
  const opened = new Date(y, m - 1, d, 17, 10).getTime();
  assert.ok(opened < waiting[0].at, 'the moment it was planned for is still to come');
  const memory = visit({ ...begun, waiting }, opened);
  assert.equal(memory.past.length, 1);
  assert.equal(memory.past[0].answered, true);
  assert.notEqual(ask(memory, opened)[0].line, waiting[0].line);
});

test('the sample goes into a backup as soon as somebody has worked on it', async () => {
  const sample = sampleJob(TODAY, NOW);
  assert.deepEqual(B.forBackup([sample, roof('x')]), [roof('x')]);
  const used = must(J.placeSerial(sample, 'sample-dormer', at(0, 0), 'TS4400269999', NOW + 5));
  assert.deepEqual(B.forBackup([used]), [used]);
  roofs.open();
  keep.addJob(used);
  assert.equal(await giveBackup(), 'given');
  assert.equal(JSON.parse(device.shared.at(-1).text).jobs.length, 1);
});

test('a note is kept when the page is left, without a word when its module is gone', () => {
  roofs.open();
  keep.addJob(mapped('xx'));
  const note = () => roofs.store().jobs.find((j) => j.id === 'job1').faces[0].spots[1].note;
  assert.equal(keep.keepNote('job1', 'S/0/1', ' clamp loose '), true);
  assert.equal(note(), 'clamp loose');
  const before = roofs.store().jobs;
  assert.equal(keep.keepNote('job1', 'S/0/1', 'clamp loose'), true);
  assert.equal(roofs.store().jobs, before, 'nothing new, nothing written');
  assert.equal(keep.keepNote('job1', 'S/9/9', 'x'), false);
  assert.equal(keep.keepNote('nobody', 'S/0/1', 'x'), false);
  assert.deepEqual(device.alerts, []);
});

test('Android: a device without a camera can install the app', () => {
  const load = createRequire(import.meta.url);
  const { optionalCamera } = load('../plugins/optional-camera.js');
  const before = { manifest: { $: {}, 'uses-feature': [{ $: { 'android:name': 'x' } }] } };
  const { manifest } = optionalCamera(optionalCamera(before));
  assert.deepEqual(
    manifest['uses-feature'].map(({ $ }) => [$['android:name'], $['android:required']]),
    [
      ['x', undefined],
      ['android.hardware.camera', 'false'],
      ['android.hardware.camera.autofocus', 'false'],
    ],
  );
  assert.ok(load('../app.json').expo.plugins.includes('./plugins/optional-camera.js'));
});
