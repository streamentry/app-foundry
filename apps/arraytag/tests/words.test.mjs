import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkJob } from '../src/model/checks.ts';
import {
  doubtLine,
  checkLine,
  group,
  open,
  paneSpeech,
  REFUSED,
  tail,
  UNREADABLE,
} from '../src/model/words.ts';
import { swapModule, wire } from '../src/model/job.ts';
import { judge } from '../src/model/label.ts';
import { at, batch, mapped, must, NOW, put, roof, string, TODAY } from './kit.mjs';

test('a pane is read out with its place, its string and its last four signs', () => {
  let job = string(put(roof('xxx xxx'), 1, 2, 'JKM24004821'), 'A');
  for (const k of ['S/0/0', 'S/0/1', 'S/0/2', 'S/1/0', 'S/1/2']) job = must(wire(job, 'A', k, NOW));
  const say = (key) => paneSpeech(job, key);
  assert.equal(say('S/1/2'), 'Row 2, column 3, string A position 5, serial ending 4821');
  assert.equal(say('S/1/1'), 'Row 2, column 2, empty');
  assert.equal(paneSpeech(roof('.x'), 'S/0/0'), 'Row 1, column 1, no module');
});

test('serials are cut for the pane and grouped for reading aloud', () => {
  assert.equal(tail('JKM24004821'), '4821');
  assert.equal(group('JKM24004821'), 'JKM2 4004 821');
});

test('a doubt names the place or the difference', () => {
  const job = mapped('xxxxxx');
  const line = (raw) => doubtLine(job, judge(job, 'S', at(0, 5), raw).why);
  assert.equal(line(batch(2)), 'Already at South, row 1, column 2.');
  assert.equal(line('JKM240099'), 'The others here have 12 signs.');
  assert.equal(line('LRX240000099'), 'The others here start with JKM.');
  assert.equal(line('JKM24O000099'), 'Sign 6 is a digit on the others.');
});

test('each check is one short line', () => {
  let job = string(put(put(mapped('xxxxxxx'), 0, 1, batch(1)), 0, 4, 'JKM240O00005'), 'A', 2);
  job = {
    ...job,
    faces: [
      {
        ...job.faces[0],
        spots: job.faces[0].spots.with(6, { ...job.faces[0].spots[6], serial: '' }),
      },
    ],
  };
  assert.deepEqual(
    checkJob(job).map((c) => checkLine(job, c)),
    [
      ['Repeated serial', 'South, row 1, column 1. Also at row 1, column 2.'],
      ['Repeated serial', 'South, row 1, column 2. Also at row 1, column 1.'],
      ['Unlike its neighbors', 'South, row 1, column 5. Sign 7 is a digit on the others.'],
      ['String A', '0 modules, planned 2.'],
      ['No serial', 'South, row 1, column 7.'],
    ],
  );
});

test('what is open is said in one phrase', () => {
  assert.equal(open(roof('x')), '1 place without a serial');
  assert.equal(open(string(mapped('xx'), 'A', 2)), '1 point to check');
  assert.equal(open(string(roof('xx'), 'A', 2)), '2 places without a serial and 1 point to check');
  assert.equal(open(mapped('xx')), '');
});

test('every refusal has words', () => {
  const how = { fresh: batch(1), reason: 'fault', day: TODAY, note: '' };
  assert.ok(REFUSED[swapModule(mapped('x'), 'S', at(0, 0), how, NOW).why]);
  for (const line of [...Object.values(REFUSED), ...Object.values(UNREADABLE)])
    assert.match(line, /^[A-Z].*\.$/);
});
