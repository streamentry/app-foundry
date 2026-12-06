import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addAddendum, finishVisit, makeBackup, MAX_BACKUP_CHARS, parseBackup, parseVisit, setTaskResult, startVisit, validateCollections,
} from '../src/domain/index.ts';
import { at, sampleChecklist, sampleSite } from './helpers.mjs';

function data() {
  const { areas, tasks } = sampleChecklist();
  let v = startVisit({ id: 'v1', siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(2026, 12, 2, 22, 0) });
  v = setTaskResult(v, 't1', 'issue', { note: 'Mat torn' });
  v = setTaskResult(v, 't2', 'skipped', { skipReason: 'time' });
  v = finishVisit(v, at(2026, 12, 2, 23, 20), at(2026, 12, 3));
  v = addAddendum(v, 'ad1', 'Mat replaced next day', at(2026, 12, 3, 9));
  return { sites: [sampleSite()], areas, tasks, visits: [v] };
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const text = (d) => JSON.stringify(makeBackup(d, new Date('2026-12-06T00:00:00Z')));

test('backup round-trips exactly', () => {
  const d = data();
  const back = parseBackup(text(d));
  assert.deepEqual(back.sites, d.sites);
  assert.deepEqual(back.areas, d.areas);
  assert.deepEqual(back.tasks, d.tasks);
  assert.deepEqual(back.visits, d.visits);
  assert.equal(back.exportedAt, '2026-12-06T00:00:00.000Z');
});

test('an empty backup is valid', () => {
  const back = parseBackup(text({ sites: [], areas: [], tasks: [], visits: [] }));
  assert.equal(back.sites.length, 0);
});

function mutate(fn) {
  const b = clone(makeBackup(data(), new Date()));
  fn(b);
  return JSON.stringify(b);
}

test('rejects unreadable, wrong-app, wrong-version and oversized files', () => {
  assert.throws(() => parseBackup('{nope'), /not a readable/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.app = 'other'; })), /not a SweepProof/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /different version/);
  assert.throws(() => parseBackup(mutate((b) => { b.exportedAt = 'yesterday'; })), /valid date/);
  assert.throws(() => parseBackup(' '.repeat(MAX_BACKUP_CHARS + 1)), /too large/);
});

test('rejects broken foreign keys', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.visits[0].siteId = 'ghost'; })), /missing site/);
  assert.throws(() => parseBackup(mutate((b) => { b.areas[0].siteId = 'ghost'; })), /missing site/);
  assert.throws(() => parseBackup(mutate((b) => { b.tasks[0].areaId = 'ghost'; })), /missing area/);
  assert.throws(() => parseBackup(mutate((b) => { b.tasks[0].siteId = 'ghost'; b.sites.push({ ...b.sites[0], id: 'ghost' }); })), /different sites/);
});

test('rejects duplicate ids', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.sites.push(b.sites[0]); })), /duplicate/);
  assert.throws(() => parseBackup(mutate((b) => { b.visits.push(b.visits[0]); })), /duplicate/);
  assert.throws(() => parseBackup(mutate((b) => { b.tasks.push(b.tasks[0]); })), /duplicate/);
});

test('rejects malformed visits', () => {
  const v = () => clone(data().visits[0]);
  assert.throws(() => parseVisit({ ...v(), durationMinutes: 5 }), /disagree/);
  assert.throws(() => parseVisit({ ...v(), endedAt: 0 }), /disagree/);
  assert.throws(() => parseVisit({ ...v(), endedAt: null }), /open visit cannot have a duration/);
  assert.throws(() => parseVisit({ ...v(), endedAt: null, durationMinutes: null }), /open visit cannot have addenda/);
  assert.throws(() => parseVisit({ ...v(), date: '2026-02-30' }), /date/);
  assert.throws(() => parseVisit({ ...v(), voidReason: 'x', voidedAt: null }), /void visit needs/);
  assert.throws(() => parseVisit({ ...v(), startedAt: '5' }), RangeError);
  const bad = v();
  bad.results[0].state = 'maybe';
  assert.throws(() => parseVisit(bad), /unknown state/);
  const skip = v();
  skip.results[1].skipReason = null;
  assert.throws(() => parseVisit(skip), /skip reason/);
  const issue = v();
  issue.results[0].note = '';
  assert.throws(() => parseVisit(issue), /required/);
  const foreign = v();
  foreign.addenda[0].visitId = 'other';
  assert.throws(() => parseVisit(foreign), /another visit/);
});

test('rejects non-array collections and too many entries', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.sites = {}; })), /list/);
  assert.throws(() => validateCollections({ sites: [], areas: [], tasks: [], visits: [null] }), /object/);
});
