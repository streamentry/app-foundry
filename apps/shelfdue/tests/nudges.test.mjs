import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf } from '../src/domain/dates.ts';
import {
  MONTH_LINES,
  PULL_LINES,
  QUIET_LINES,
  WALK_LINES,
  planNudges,
  walkFacts,
  rotate,
  settleNudges,
} from '../src/domain/nudges.ts';
import { EMPTY_LOG } from '../src/domain/settings.ts';
import { EMPTY_SHOP } from '../src/domain/shop.ts';
import { walkOn } from '../src/domain/walk.ts';
import { act, at, batch, shopOf } from './kit.mjs';

const NOW = at('2026-12-24', 10);
const ALL = { walk: true, month: true, quiet: true, hour: 8 };
const plan = (shop, extra = {}) =>
  planNudges({ shop, prefs: ALL, now: NOW, lastOpenAt: NOW, log: EMPTY_LOG, ...extra });
const when = (n) => `${dayOf(n.at)} ${new Date(n.at).getHours()}`;

test('every kind has at least six lines, all different', () => {
  const facts = {
    n: 4,
    pull: 2,
    first: 'Dairy',
    pullAt: 'Bakery',
    month: 'December',
    pulled: 9,
    product: 'milk',
    products: 3,
  };
  for (const pool of [WALK_LINES, PULL_LINES, MONTH_LINES, QUIET_LINES]) {
    const said = pool.map((line) => line(facts));
    assert.ok(said.length >= 6);
    assert.equal(new Set(said).size, said.length);
    for (const s of said) {
      assert.ok(s.length <= 110 && !/undefined|NaN/.test(s), s);
      // A note may arrive at any hour up to eleven and says nothing about how the shop's day is going.
      assert.ok(!/morning|overnight|before you open|doors/i.test(s), s);
    }
  }
});

test('lines follow on from the last one delivered and never repeat twice in a row', () => {
  assert.equal(rotate(-1, 6), 0);
  assert.equal(rotate(5, 6), 0);
  assert.equal(rotate(2, 6), 3);
  for (let last = -1; last < 6; last += 1)
    for (let step = 0; step < 5; step += 1) {
      assert.notEqual(rotate(last, 6, step), step === 0 ? last : rotate(last, 6, step - 1));
    }
  // Planning again before anything was delivered offers the same next line, not one further on.
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-28', 6);
  const prefs = { ...ALL, month: false, quiet: false };
  const first = plan(s, { prefs });
  const again = plan(s, { prefs, log: settleNudges(first.log, NOW) });
  assert.deepEqual(
    again.notes.map((n) => n.line),
    first.notes.map((n) => n.line),
  );
  // Once the first has been delivered, the next plan starts after it.
  const later = at('2026-12-25', 9);
  const settled = settleNudges(first.log, later);
  assert.equal(settled.lastLine.walk, first.notes[0].line);
  const next = plan(s, { prefs, log: settled, now: later, lastOpenAt: later });
  assert.notEqual(next.notes[0].line, first.notes[0].line);
});

test('a note names the section that has the pull, and the product with the most units', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-27', 6); // Dairy: markdown on the 25th
  s = batch(s, 'r1', 'rice', '2026-12-24', 6); // Dry: pull on the 25th
  const walk = walkOn(s, '2026-12-25');
  assert.deepEqual(walkFacts(walk), { n: 2, pull: 1, first: 'Dairy', pullAt: 'Dry' });
  // Value ranks milk first in Losses; the note counts units, so it names rice.
  let t = shopOf();
  t = batch(t, 'm1', 'milk', '2026-12-20', 6);
  t = act(t, 'm1', 'pull', '2026-12-21', 1);
  t = batch(t, 'r1', 'rice', '2026-12-20', 9);
  t = act(t, 'r1', 'pull', '2026-12-21', 9);
  const { notes } = plan(t, { prefs: { ...ALL, walk: false, quiet: false } });
  for (let line = 0; line < 6; line += 1) {
    const said = MONTH_LINES[line]({ month: 'December', pulled: 10, product: 'rice', products: 2 });
    if (notes[0].line === line) assert.equal(notes[0].body, said);
  }
  assert.match(notes[0].body, /10 units/);
  assert.doesNotMatch(notes[0].body, /milk/);
});

test('opened on the first before the hour, last month is still announced that day', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-20', 6);
  s = act(s, 'm1', 'pull', '2026-12-21', 2);
  const prefs = { ...ALL, walk: false, quiet: false };
  const early = at('2027-01-01', 7);
  const { notes, log } = plan(s, { prefs, now: early, lastOpenAt: early });
  assert.deepEqual(
    notes.map((n) => [when(n), n.tag]),
    [['2027-01-01 8', '2026-12']],
  );
  const sent = settleNudges(log, at('2027-01-01', 9));
  assert.deepEqual(
    plan(s, { prefs, log: sent, now: at('2027-01-02', 7), lastOpenAt: at('2027-01-02', 7) }).notes,
    [],
  );
  // After the third it is no longer news.
  assert.deepEqual(
    plan(s, { prefs, now: at('2027-01-04', 7), lastOpenAt: at('2027-01-04', 7) }).notes,
    [],
  );
});

test('with nothing on the log and no products there is nothing to say', () => {
  assert.deepEqual(plan(EMPTY_SHOP).notes, []);
});

test('walk notes go out the next morning with jobs, then thin out, then stop', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-28', 6); // first markdown from 25 Dec
  const { notes, log } = plan(s, { prefs: { ...ALL, month: false, quiet: false } });
  assert.deepEqual(notes.map(when), ['2026-12-25 8', '2026-12-27 8', '2026-12-31 8']);
  assert.deepEqual(
    notes.map((n) => n.kind),
    ['walk', 'walk', 'walk'],
  );
  assert.equal(notes[0].title, '1 to mark down today');
  assert.match(notes[0].body, /Dairy/);
  assert.equal(notes[2].title, '1 to pull today');
  assert.equal(new Set(notes.map((n) => n.line)).size, 3);
  assert.deepEqual(
    log.planned.map((p) => p.tag),
    ['2026-12-25', '2026-12-27', '2026-12-31'],
  );
  // Nothing was delivered yet, so nothing is remembered as heard.
  assert.equal(log.lastLine.walk, -1);
});

test('a walk note waits for the first day that has jobs', () => {
  let s = shopOf();
  s = batch(s, 'r1', 'rice', '2027-02-05', 6); // first markdown from 6 Jan
  const { notes } = plan(s, { prefs: { ...ALL, month: false, quiet: false } });
  assert.deepEqual(notes.map(when), ['2027-01-06 8', '2027-01-08 8', '2027-01-12 8']);
});

test('nothing is planned beyond three weeks without opening the app', () => {
  let s = shopOf();
  s = batch(s, 'r1', 'rice', '2027-02-20', 6); // first markdown from 21 Jan, past the limit
  assert.deepEqual(plan(s, { prefs: { ...ALL, month: false, quiet: false } }).notes, []);
  s = batch(s, 'm1', 'milk', '2027-01-15', 6); // 12 Jan
  const { notes } = plan(s, { prefs: { ...ALL, month: false, quiet: false } });
  assert.deepEqual(notes.map(when), ['2027-01-12 8', '2027-01-14 8']);
});

test('answering today leaves tomorrow quiet', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-31', 6);
  s = act(s, 'y1', 'markdown', '2026-12-24', 6, 30, 'first');
  const { notes } = plan(s, { prefs: { ...ALL, month: false, quiet: false } });
  // The final step starts two days before the date.
  assert.equal(when(notes[0]), '2026-12-29 8');
});

test('the month note goes out once, on the first, when something was pulled', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-20', 6);
  assert.deepEqual(plan(s, { prefs: { ...ALL, walk: false, quiet: false } }).notes, []);
  s = act(s, 'm1', 'pull', '2026-12-21', 2);
  const { notes, log } = plan(s, { prefs: { ...ALL, walk: false, quiet: false } });
  assert.deepEqual(notes.map(when), ['2027-01-01 8']);
  assert.equal(notes[0].title, 'December losses');
  assert.match(notes[0].body, /2 units/);
  // Before it is due nothing is remembered; after, the month is not announced again.
  assert.equal(settleNudges(log, NOW).monthSent, null);
  const later = settleNudges(log, at('2027-01-01', 9));
  assert.deepEqual([later.monthSent, later.planned], ['2026-12', []]);
  assert.deepEqual(plan(s, { prefs: { ...ALL, walk: false, quiet: false }, log: later }).notes, []);
});

test('the month note takes its day from the walk note: one note a day', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-20', 6);
  s = act(s, 'm1', 'pull', '2026-12-21', 2);
  s = batch(s, 'm2', 'milk', '2027-01-03', 6); // first markdown from 31 Dec
  const { notes } = plan(s, { now: at('2026-12-30', 10), lastOpenAt: at('2026-12-30', 10) });
  const days = notes.map((n) => dayOf(n.at));
  assert.equal(new Set(days).size, days.length);
  assert.equal(notes.find((n) => dayOf(n.at) === '2027-01-01').kind, 'month');
});

test('an empty log is mentioned once per quiet spell', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-20', 6);
  s = act(s, 'm1', 'sold', '2026-12-21', 0);
  const prefs = { ...ALL, walk: false, month: false };
  const { notes, log } = plan(s, { prefs });
  assert.deepEqual(notes.map(when), ['2026-12-29 8']);
  assert.equal(notes[0].kind, 'quiet');
  const later = settleNudges(log, at('2026-12-30'));
  assert.deepEqual(
    plan(s, { prefs, log: later, now: at('2026-12-30'), lastOpenAt: at('2026-12-30') }).notes,
    [],
  );
  // A new batch that closes starts a new spell.
  let t = batch(s, 'm2', 'milk', '2027-01-05', 6, '2026-12-30');
  t = act(t, 'm2', 'sold', '2026-12-31', 0);
  const again = plan(t, {
    prefs,
    log: later,
    now: at('2026-12-31', 12),
    lastOpenAt: at('2026-12-31', 12),
  });
  assert.equal(again.notes.length, 1);
  // An open batch means the log is not empty.
  const open = batch(s, 'm3', 'milk', '2027-03-01', 6);
  assert.deepEqual(plan(open, { prefs }).notes, []);
});

test('switched-off kinds are never planned and the hour stays within the day', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-25', 6);
  assert.deepEqual(
    plan(s, { prefs: { walk: false, month: false, quiet: false, hour: 8 } }).notes,
    [],
  );
  const early = plan(s, { prefs: { ...ALL, hour: 3 } }).notes[0];
  assert.equal(new Date(early.at).getHours(), 6);
  const late = plan(s, { prefs: { ...ALL, hour: 23 } }).notes[0];
  assert.equal(new Date(late.at).getHours(), 11);
});
