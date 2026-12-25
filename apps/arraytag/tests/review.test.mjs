/** Found in the review pass of 2026-12-25. Each of these failed, or was a suspicion worth keeping an eye on. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBundle, writeBundle } from '../src/model/bundle.ts';
import { checkJob } from '../src/model/checks.ts';
import { jobCsv } from '../src/model/csv.ts';
import * as J from '../src/model/job.ts';
import { NO_MEMORY } from '../src/model/memory.ts';
import { planNudges } from '../src/model/nudge.ts';
import { jobPaper } from '../src/model/paper.ts';
import { FIRST_PREFS } from '../src/model/prefs.ts';
import { cornerRun, landNext, nextPlace, skipNext, startRun, takeBack } from '../src/model/run.ts';
import { readJob } from '../src/model/valid.ts';
import { modulesOn } from '../src/model/board.ts';
import { at, batch, mapped, must, NOW, put, roof, string, TODAY } from './kit.mjs';

const DAY = 86_400_000;
const path = (job, id) => job.strands.find((s) => s.id === id).path.join(' ');

test('"Fill the rest" goes over everything that is left, whichever way it is walked', () => {
  for (const pattern of ['rows', 'snake', 'columns'])
    for (const right of [true, false])
      for (const down of [true, false]) {
        const way = { pattern, right, down };
        let job = put(put(roof('xx.x .xxx x..x'), 1, 2, 'KEEP0001'), 0, 3, 'KEEP0002');
        job = must(cornerRun(job, 'S', way, NOW));
        let n = 0;
        while (nextPlace(job.faces[0]) !== null)
          job = must(landNext(job, 'S', batch((n += 1)), NOW));
        assert.ok(
          modulesOn(job.faces[0]).every((m) => m.spot.serial !== ''),
          JSON.stringify(way),
        );
        assert.equal(n, 6);
      }
});

test('a string that was begun from the right runs on to the left', () => {
  const way = { pattern: 'snake', right: true, down: true };
  let job = string(roof('xxxx xxxx'), 'A', 6);
  for (const c of [3, 2]) job = must(J.wire(job, 'A', `S/0/${c}`, NOW));
  job = must(J.wireOn(job, 'A', 'S', way, NOW));
  assert.equal(path(job, 'A'), 'S/0/3 S/0/2 S/0/1 S/0/0 S/1/0 S/1/1');
});

test('a string that was begun at the bottom of a column runs on upwards', () => {
  const way = { pattern: 'columns', right: true, down: true };
  let job = string(roof('xx xx xx'), 'A', 4);
  for (const r of [2, 1]) job = must(J.wire(job, 'A', `S/${r}/0`, NOW));
  job = must(J.wireOn(job, 'A', 'S', way, NOW));
  assert.equal(path(job, 'A'), 'S/2/0 S/1/0 S/0/0 S/2/1');
});

test('nudges from a clock that was wrong do not hold back the real ones', () => {
  const past = [
    { at: NOW + 400 * DAY, kind: 'gaps', line: 0, subject: 'gaps:job1', answered: false },
  ];
  const memory = { ...NO_MEMORY, answer: 'yes', lastVisit: TODAY, past };
  const jobs = [put(roof('xx'), 0, 0, batch(1))];
  assert.equal(planNudges({ jobs, prefs: FIRST_PREFS, memory, now: NOW, allowed: true }).length, 1);
});

test('a drawing in the PDF never gets taller than a page', () => {
  for (const lay of ['portrait', 'landscape']) {
    const job = must(
      J.addFace(
        J.newJob({ id: 'a', name: 'a', day: TODAY }, NOW),
        { id: 'S', name: 'S', rows: 20, cols: 2, lay },
        NOW,
      ),
    );
    const heights = [...jobPaper(job, { company: '', today: TODAY }).matchAll(/height:(\d+)px/g)];
    assert.equal(heights.length, 20);
    assert.ok(heights.reduce((sum, [, h]) => sum + Number(h), 0) <= 620, lay);
  }
});

test('a string label or a model that looks like a date stays text in the CSV', () => {
  let job = string(roof('x'), 'A', null, '1-2');
  job = must(J.wire(job, 'A', 'S/0/0', NOW));
  job = must(
    J.keepGear(job, { id: 'g', kind: 'inverter', make: 'x', model: '5-10', serial: '' }, NOW),
  );
  assert.match(jobCsv(job), /,'1-2,/);
  assert.match(jobCsv(job), /,'5-10,/);
});

test('a swap to a serial that is on the roof already shows up, and taking it back clears it', () => {
  const how = { fresh: batch(2), reason: 'fault', day: TODAY, note: '' };
  let job = must(J.swapModule(mapped('xx'), 'S', at(0, 0), how, NOW));
  assert.deepEqual(
    checkJob(job).map((c) => c.kind),
    ['twin', 'twin'],
  );
  job = must(J.takeSwapBack(job, 'S', at(0, 0), NOW));
  assert.deepEqual(checkJob(job), []);
});

test('2,000 random taps: every job on the way can be stored and restored unchanged', () => {
  let seed = 20261225;
  const pick = (n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  let job = roof('xxxx xx.x xxxx');
  let trail = null;
  const way = () => ({
    pattern: ['rows', 'snake', 'columns'][pick(3)],
    right: pick(2) === 0,
    down: pick(2) === 0,
  });
  const place = () => at(pick(5), pick(5));
  const key = () => `S/${pick(5)}/${pick(5)}`;
  const strand = () => `T${pick(3)}`;
  const acts = [
    () => J.placeSerial(job, 'S', place(), batch(pick(30)), NOW),
    () => J.clearSerial(job, 'S', place(), NOW),
    () => J.switchSpot(job, 'S', place(), NOW),
    () => J.sizeFace(job, 'S', 1 + pick(5), 1 + pick(5), NOW),
    () =>
      J.swapModule(
        job,
        'S',
        place(),
        { fresh: batch(pick(30)), reason: 'other', day: TODAY, note: '' },
        NOW,
      ),
    () => J.takeSwapBack(job, 'S', place(), NOW),
    () => J.addStrand(job, { id: strand(), label: `L${pick(9)}`, planned: 1 + pick(9) }, NOW),
    () => J.removeStrand(job, strand(), NOW),
    () => J.wire(job, strand(), key(), NOW),
    () => J.wireOn(job, strand(), 'S', way(), NOW),
    () => J.markOkay(job, 'S', place(), NOW),
    () => startRun(job, 'S', place(), way(), NOW),
    () => (trail = landNext(job, 'S', batch(pick(30)), NOW)),
    () => (trail = skipNext(job, 'S', NOW)),
    () => (trail?.ok ? takeBack(job, trail.step, NOW) : { ok: false }),
  ];
  let worked = 0;
  for (let i = 0; i < 2000; i += 1) {
    const done = acts[pick(acts.length)]();
    if (!done.ok) continue;
    worked += 1;
    job = done.job;
    const read = readJob(JSON.parse(JSON.stringify(job)));
    assert.equal(read.ok, true, `step ${i}: ${read.why}`);
    assert.deepEqual(read.job, job);
  }
  assert.ok(worked > 500, String(worked));
  const file = writeBundle([job], FIRST_PREFS, NOW);
  assert.deepEqual(readBundle(file.text).jobs, [job]);
});
