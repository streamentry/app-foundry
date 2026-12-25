import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT, MOST_BYTES, readBundle, writeBundle } from '../src/model/bundle.ts';
import { readJob } from '../src/model/valid.ts';
import { FIRST_PREFS, readPrefs } from '../src/model/prefs.ts';
import { addFace, keepGear, noteSpot, swapModule, wire } from '../src/model/job.ts';
import { startRun, skipNext } from '../src/model/run.ts';
import { sampleJob } from '../src/model/sample.ts';
import { at, batch, mapped, must, NOW, put, roof, string, TODAY } from './kit.mjs';

const way = { pattern: 'snake', right: false, down: true };
function rich() {
  let job = string(string(mapped('xxx x.x'), 'A', 3), 'B');
  for (const k of ['S/0/0', 'S/0/1', 'S/1/2']) job = must(wire(job, 'A', k, NOW));
  job = must(
    addFace(job, { id: 'E', name: 'East "annex"', rows: 1, cols: 2, lay: 'landscape' }, NOW),
  );
  job = must(startRun(job, 'E', at(0, 1), way, NOW));
  job = must(skipNext(job, 'E', NOW));
  job = must(noteSpot(job, 'S', at(0, 1), 'clamp, "tight"\nsecond line', NOW));
  job = must(
    keepGear(job, { id: 'g', kind: 'inverter', make: 'Acme', model: 'X5', serial: 'inv 1' }, NOW),
  );
  const how = { fresh: batch(90), reason: 'claim', day: TODAY, note: 'hail' };
  return { ...must(swapModule(job, 'S', at(0, 0), how, NOW)), sentAt: NOW };
}
const file = (jobs, prefs = FIRST_PREFS) => {
  const made = writeBundle(jobs, prefs, NOW);
  assert.ok(made.ok);
  return made.text;
};
const spoil = (change) => {
  const v = JSON.parse(file([rich()]));
  change(v.jobs[0], v);
  const r = readBundle(JSON.stringify(v));
  return r.ok ? 'accepted' : r.why;
};

test('everything comes back from a backup as it was', () => {
  const jobs = [rich(), { ...roof('x.'), id: 'job2' }, sampleJob(TODAY, NOW)];
  const prefs = { ...FIRST_PREFS, company: 'Søl & Sønner', hour: 7, copy: false };
  assert.deepEqual(readBundle(file(jobs, prefs)), { ok: true, jobs, prefs, madeAt: NOW });
  assert.equal(readBundle('\uFEFF' + file(jobs)).ok, true, 'saved again by an editor');
});

test('a file that is not ours, not whole or from a newer app is refused with the reason', () => {
  assert.equal(readBundle('{"app":"arraytag"').why, 'not-json');
  assert.equal(readBundle('[]').why, 'not-ours');
  assert.equal(readBundle('{"app":"crateback","what":"backup"}').why, 'not-ours');
  assert.equal(
    spoil((_, v) => (v.format = FORMAT + 1)),
    'newer',
  );
  assert.equal(
    spoil((_, v) => (v.format = '1')),
    'shape',
  );
  assert.equal(
    spoil((_, v) => (v.prefs.hour = 99)),
    'prefs',
  );
  assert.equal(
    spoil((_, v) => v.jobs.push(v.jobs[0])),
    'repeat',
  );
  assert.equal(readBundle('x'.repeat(MOST_BYTES + 1)).why, 'too-big');
});

test('one bad thing anywhere refuses the whole file', () => {
  const S = (j) => j.faces[0];
  const cases = {
    'a day that does not exist': [(j) => (j.day = '2026-02-30'), 'shape'],
    'no name': [(j) => (j.name = ' '), 'shape'],
    'a place missing': [(j) => S(j).spots.pop(), 'shape'],
    'a face too large': [(j) => (S(j).rows = 21), 'shape'],
    'half a row': [(j) => (S(j).rows = 1.5), 'shape'],
    'a serial with a line break': [(j) => (S(j).spots[1].serial = 'JKM\n240001'), 'serial'],
    'a serial in small letters': [(j) => (S(j).spots[1].serial = 'jkm240001'), 'serial'],
    'a serial where no module is': [(j) => (S(j).spots[4].serial = 'JKM240001'), 'shape'],
    'a history that does not end here': [(j) => (S(j).spots[0].serial = 'OTHER0001'), 'history'],
    'a string with a module that is not there': [(j) => j.strands[0].path.push('S/9/9'), 'link'],
    'a string over a skylight': [(j) => j.strands[0].path.push('S/1/1'), 'link'],
    'one module on two strings': [(j) => j.strands[1].path.push('S/0/0'), 'repeat'],
    'one module twice on a string': [(j) => j.strands[0].path.push('S/0/0'), 'repeat'],
    'two strings with one label': [(j) => (j.strands[1].label = 'a'), 'repeat'],
    'two faces with one id': [(j) => (j.faces[1].id = 'S'), 'repeat'],
    'a run from outside': [(j) => (j.faces[1].run.from.col = 7), 'shape'],
    'an unknown reason': [(j) => (S(j).spots[0].swaps[0].reason = 'x'), 'shape'],
    'a planned count of a half': [(j) => (j.strands[0].planned = 2.5), 'shape'],
    'a time that is text': [(j) => (j.changedAt = 'now'), 'shape'],
  };
  for (const [name, [change, why]] of Object.entries(cases)) assert.equal(spoil(change), why, name);
});

test('repeated serials do not stop a restore: they are for the checks', () => {
  assert.equal(readJob(JSON.parse(JSON.stringify(put(mapped('xx'), 0, 1, batch(1))))).ok, true);
});

test('unknown extra fields are dropped, not kept', () => {
  const r = readJob({ ...JSON.parse(JSON.stringify(roof('x'))), __proto__: null, extra: 1 });
  assert.deepEqual(r.job, roof('x'));
});

test('a backup that could not be opened again is not written', () => {
  assert.deepEqual(writeBundle([rich()], FIRST_PREFS, NOW, 100), { ok: false });
});

test('settings are read whole or not at all', () => {
  assert.deepEqual(readPrefs(JSON.parse(JSON.stringify(FIRST_PREFS))), FIRST_PREFS);
  for (const bad of [
    null,
    {},
    { ...FIRST_PREFS, gaps: 1 },
    { ...FIRST_PREFS, company: 'x'.repeat(200) },
  ])
    assert.equal(readPrefs(bad), null);
});

test('the sample is a valid job with something to find in it', () => {
  assert.equal(readJob(JSON.parse(JSON.stringify(sampleJob(TODAY, NOW)))).ok, true);
});
