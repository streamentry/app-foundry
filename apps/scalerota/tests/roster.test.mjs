import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, assertDateKey, csvCell, daysBetween, describeEvent, describeNextFeed, describeSinceMeal, describeTrend,
  formatGrams, formatLengthCm, makeAnimal, makeBackup, makeEvent, newId, nextFeedDue, parseBackup, parseCount,
  parseGrams, parseLengthMm, percentChange, quickEvent, refusalStreak, shedIntervals, sortEvents, summarize,
  summarizeAnimal, toCSV, weightTrend,
} from '../src/domain/roster.ts';

const animal = (extra = {}) => makeAnimal({
  id: 'a1', name: 'Mango', species: 'Ball python', morph: 'Pastel', sex: 'female', sinceDate: null,
  enclosure: 'Rack A · Tub 3', feedIntervalDays: 10, notes: '', ...extra,
});
let tick = 1_000;
const base = (id, date, extra = {}) => ({ id, animalId: 'a1', date, loggedAt: tick++, note: '', ...extra });
const feed = (id, date, outcome = 'eaten', extra = {}) => makeEvent({ ...base(id, date), kind: 'feed', item: 'Mouse', count: 1, outcome, ...extra });
const shed = (id, date, kind = 'complete') => makeEvent({ ...base(id, date), kind: 'shed', shed: kind });
const weight = (id, date, grams, lengthMm = null) => makeEvent({ ...base(id, date), kind: 'weight', grams, lengthMm });

test('date keys reject impossible dates; day math crosses months, leap days and DST', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-13-01'), RangeError);
  assert.throws(() => assertDateKey('26-01-01'), RangeError);
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.equal(addDays('2026-12-28', 10), '2027-01-07');
  assert.equal(addDays('2028-02-25', 4), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-24', '2026-11-02'), 9);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
});

test('next feed counts the owner interval from the last feeding entry of any outcome', () => {
  const a = animal();
  assert.equal(nextFeedDue(a, []), null);
  assert.equal(nextFeedDue(a, [feed('f1', '2026-11-20'), feed('f2', '2026-11-28', 'refused')]), '2026-12-08');
  assert.equal(nextFeedDue(animal({ feedIntervalDays: null }), [feed('f1', '2026-11-20')]), null);
});

test('feed status boundaries and wording', () => {
  const a = animal({ feedIntervalDays: 7 });
  const at = (date, today) => summarizeAnimal(a, [feed('f', date)], today);
  assert.equal(at('2026-11-26', '2026-12-04').feedStatus, 'overdue');
  assert.equal(describeNextFeed(at('2026-11-26', '2026-12-04')), 'Feeding day was 1 day ago');
  assert.equal(at('2026-11-27', '2026-12-04').feedStatus, 'today');
  assert.equal(describeNextFeed(at('2026-11-27', '2026-12-04')), 'Feeding day today');
  assert.equal(describeNextFeed(at('2026-11-28', '2026-12-04')), 'Next feeding tomorrow');
  assert.equal(describeNextFeed(at('2026-12-01', '2026-12-04')), 'Next feeding in 4 days');
  assert.equal(summarizeAnimal(a, [], '2026-12-04').feedStatus, 'unlogged');
  assert.equal(summarizeAnimal(animal({ feedIntervalDays: null }), [], '2026-12-04').feedStatus, 'no-interval');
});

test('days since last meal ignore refusals and regurgitations', () => {
  const events = [feed('f1', '2026-11-20'), feed('f2', '2026-11-27', 'regurgitated'), feed('f3', '2026-12-01', 'refused')];
  const s = summarizeAnimal(animal(), events, '2026-12-04');
  assert.equal(s.lastMeal.id, 'f1');
  assert.equal(s.lastFeed.id, 'f3');
  assert.equal(s.daysSinceMeal, 14);
  assert.equal(describeSinceMeal(s), '14 days since last meal');
  assert.equal(describeSinceMeal({ daysSinceMeal: 1 }), '1 day since last meal');
  assert.equal(describeSinceMeal({ daysSinceMeal: 0 }), 'Ate today');
  assert.equal(describeSinceMeal({ daysSinceMeal: null }), 'No meal logged');
});

test('refusal streak counts back from the newest feed, ordered within a day by log time', () => {
  assert.equal(refusalStreak([]), 0);
  assert.equal(refusalStreak([feed('f1', '2026-11-01'), feed('f2', '2026-11-10', 'refused'), feed('f3', '2026-11-20', 'refused')]), 2);
  assert.equal(refusalStreak([feed('f1', '2026-11-10', 'refused'), feed('f2', '2026-11-20', 'regurgitated')]), 0);
  // Same date: refused first, then eaten later that day → streak 0.
  const sameDay = [feed('x1', '2026-12-01', 'refused'), feed('x2', '2026-12-01', 'eaten')];
  assert.equal(refusalStreak(sameDay), 0);
  assert.equal(refusalStreak([...sameDay].reverse()), 0);
  // Non-feed entries do not break a streak.
  assert.equal(refusalStreak([feed('r1', '2026-11-01', 'refused'), shed('s', '2026-11-03'), feed('r2', '2026-11-05', 'refused')]), 2);
});

test('shed intervals list newest gaps first and collapse same-day duplicates', () => {
  const events = [shed('s1', '2026-06-01'), shed('s2', '2026-07-15', 'partial'), shed('s3', '2026-08-20'), shed('s4', '2026-08-20'), shed('s5', '2026-10-01')];
  assert.deepEqual(shedIntervals(events), [42, 36, 44]);
  assert.deepEqual(shedIntervals(events, 1), [42]);
  assert.deepEqual(shedIntervals([shed('only', '2026-01-01')]), []);
  assert.equal(summarizeAnimal(animal(), events, '2026-12-04').lastShed.date, '2026-10-01');
});

test('weight trend compares the last two weights; percent handles zero and rounding', () => {
  assert.equal(weightTrend([]), null);
  assert.equal(describeTrend(null), 'No weight logged');
  const single = weightTrend([weight('w1', '2026-11-01', 1250)]);
  assert.equal(single.percent, null);
  assert.equal(describeTrend(single), '1,250 g on 2026-11-01');
  const t = weightTrend([weight('w1', '2026-10-01', 1200), weight('w2', '2026-11-01', 1250), weight('w0', '2026-09-01', 900)]);
  assert.equal(t.latest.id, 'w2');
  assert.equal(t.previous.id, 'w1');
  assert.equal(t.deltaGrams, 50);
  assert.equal(t.percent, 4.2);
  assert.equal(describeTrend(t), '1,250 g · +50 g (+4.2%) since 2026-10-01');
  const down = weightTrend([weight('a', '2026-10-01', 300), weight('b', '2026-11-01', 290)]);
  assert.equal(down.percent, -3.3);
  assert.equal(describeTrend(down), '290 g · −10 g (−3.3%) since 2026-10-01');
  assert.equal(describeTrend(weightTrend([weight('a', '2026-10-01', 80), weight('b', '2026-11-01', 80)])), '80 g · same as previous');
  assert.equal(percentChange(0, 50), null);
  assert.equal(percentChange(100, 0), -100);
  assert.equal(percentChange(3, 4), 33.3);
});

test('strict whole-gram parsing', () => {
  assert.equal(parseGrams(''), null);
  assert.equal(parseGrams(' 85 '), 85);
  assert.equal(parseGrams('1,250'), 1250);
  assert.equal(parseGrams('200000'), 200000);
  for (const bad of ['0', '-5', '12.5', '1,25', '1e3', '85g', 'abc', '200001', '12,34,5']) {
    assert.throws(() => parseGrams(bad), RangeError, bad);
  }
  assert.equal(formatGrams(1250), '1,250 g');
  assert.equal(formatGrams(7), '7 g');
});

test('length parsing stores cm with one decimal as integer mm', () => {
  assert.equal(parseLengthMm(''), null);
  assert.equal(parseLengthMm('92.5'), 925);
  assert.equal(parseLengthMm('120'), 1200);
  assert.equal(parseLengthMm('0.1'), 1);
  for (const bad of ['0', '0.0', '92.55', '-3', '1,000', '.5', '5.', '1000.1', 'abc']) {
    assert.throws(() => parseLengthMm(bad), RangeError, bad);
  }
  assert.equal(formatLengthCm(925), '92.5');
  assert.equal(formatLengthCm(1200), '120');
  assert.equal(formatLengthCm(null), '');
});

test('count parsing and record validation', () => {
  assert.equal(parseCount('2'), 2);
  for (const bad of ['0', '100', '1.5', '', 'two']) assert.throws(() => parseCount(bad), RangeError, bad);
  assert.throws(() => makeAnimal({ ...animal(), name: '   ' }), RangeError);
  assert.throws(() => makeAnimal({ ...animal(), feedIntervalDays: 0 }), RangeError);
  assert.throws(() => makeAnimal({ ...animal(), feedIntervalDays: 2.5 }), RangeError);
  assert.throws(() => makeAnimal({ ...animal(), sex: 'other' }), RangeError);
  assert.throws(() => makeAnimal({ ...animal(), sinceDate: '2026-02-30' }), RangeError);
  assert.equal(makeAnimal({ ...animal(), name: '  Mango\u0007 ' }).name, 'Mango');
  assert.throws(() => feed('f', '2026-01-01', 'vomit'), RangeError);
  assert.throws(() => feed('f', '2026-01-01', 'eaten', { count: 0 }), RangeError);
  assert.throws(() => weight('w', '2026-01-01', 12.5), RangeError);
  assert.throws(() => weight('w', '2026-01-01', 0), RangeError);
  assert.throws(() => makeEvent({ ...base('n', '2026-01-01'), kind: 'note', note: '  ' }), /Note is required/);
  assert.throws(() => makeEvent({ ...base('c', '2026-01-01'), kind: 'care', care: 'misting' }), RangeError);
  assert.throws(() => makeEvent({ ...base('c', '2026-01-01'), kind: 'bath' }), RangeError);
});

test('quick log reuses the last food item and dates entries today', () => {
  const last = feed('f1', '2026-11-20', 'eaten', { item: 'Rat pup', count: 2 });
  const fed = quickEvent('fed', 'a1', last, '2026-12-04', 'q1', 5);
  assert.deepEqual([fed.kind, fed.outcome, fed.item, fed.count, fed.date], ['feed', 'eaten', 'Rat pup', 2, '2026-12-04']);
  const refused = quickEvent('refused', 'a1', null, '2026-12-04', 'q2', 6);
  assert.deepEqual([refused.outcome, refused.item, refused.count], ['refused', '', 1]);
  assert.equal(quickEvent('shed', 'a1', last, '2026-12-04', 'q3', 7).shed, 'complete');
});

test('event wording and ordering', () => {
  assert.equal(describeEvent(feed('f', '2026-01-01', 'eaten', { item: 'Mouse', count: 2 })), 'Eaten · 2 × Mouse');
  assert.equal(describeEvent(feed('f', '2026-01-01', 'refused', { item: '' })), 'Refused');
  assert.equal(describeEvent(weight('w', '2026-01-01', 1250, 925)), '1,250 g · 92.5 cm');
  const sorted = sortEvents([feed('a', '2026-01-01'), feed('b', '2026-02-01'), feed('c', '2026-01-01')]);
  assert.deepEqual(sorted.map((e) => e.id), ['b', 'c', 'a']);
});

test('roster keeps owner order and per-animal counts', () => {
  const b = makeAnimal({ ...animal(), id: 'a2', name: 'Basil' });
  const rows = summarize([animal(), b], [feed('f1', '2026-12-01'), { ...feed('f2', '2026-12-01'), animalId: 'a2' }], '2026-12-04');
  assert.deepEqual(rows.map((r) => r.animal.id), ['a1', 'a2']);
  assert.equal(rows[0].entryCount, 1);
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@cmd'), "'@cmd");
  assert.equal(csvCell('plain'), 'plain');
  const csv = toCSV([animal({ name: '=HYPERLINK("x")' })], [feed('f1', '2026-01-01', 'eaten', { note: 'a, "b"' }), weight('w1', '2026-01-02', 1250, 925)]);
  const [header, first, second] = csv.split('\r\n');
  assert.equal(header, 'Animal,Species,Enclosure,Date,Entry,Detail,Weight (g),Length (cm),Note');
  assert.ok(first.startsWith(`"'=HYPERLINK(""x"")"`));
  assert.ok(first.includes('1250,92.5'));
  assert.ok(second.endsWith('"a, ""b"""'));
});

test('backup round-trips every entry type and rejects broken links, duplicates, bad values and foreign files', () => {
  const b = makeAnimal({ ...animal(), id: 'a2', name: 'Basil', sinceDate: '2024-05-01', feedIntervalDays: null });
  const events = [
    feed('f1', '2026-01-01'), shed('s1', '2026-01-02', 'stuck'), weight('w1', '2026-01-03', 1250, 925),
    makeEvent({ ...base('c1', '2026-01-04'), kind: 'care', care: 'lighting' }),
    makeEvent({ ...base('n1', '2026-01-05'), kind: 'note', note: 'Moved to new tub' }),
  ];
  const json = JSON.stringify(makeBackup([animal(), b], events, new Date('2026-12-04T00:00:00Z')));
  const restored = parseBackup(json);
  assert.deepEqual(restored.animals, [animal(), b]);
  assert.deepEqual(restored.events, events);

  const mutate = (fn) => { const v = JSON.parse(json); fn(v); return JSON.stringify(v); };
  assert.throws(() => parseBackup(mutate((v) => { v.events[0].animalId = 'nope'; })), /missing animal/);
  assert.throws(() => parseBackup(mutate((v) => { v.animals.push(v.animals[0]); })), /duplicate animals/);
  assert.throws(() => parseBackup(mutate((v) => { v.events.push(v.events[1]); })), /duplicate log entries/);
  assert.throws(() => parseBackup(mutate((v) => { v.events[2].grams = 12.5; })), /whole number of grams/);
  assert.throws(() => parseBackup(mutate((v) => { v.events[0].kind = 'bath'; })), /unknown entry type/);
  assert.throws(() => parseBackup(mutate((v) => { v.animals[0].name = 42; })), /field name/);
  assert.throws(() => parseBackup(mutate((v) => { v.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((v) => { v.version = '1'; })), /not supported/);
  assert.throws(() => parseBackup(mutate((v) => { delete v.events; })), /incomplete/);
  assert.throws(() => parseBackup('{"format":"acrefolio-backup","version":1}'), /not a ScaleRota backup/);
  assert.throws(() => parseBackup('[]'), /not valid/);
  assert.throws(() => parseBackup('not json'), /not a ScaleRota backup/);
});

test('ids are prefixed and unique-ish', () => {
  assert.match(newId('ani', 1, () => 0.5), /^ani_1[0-9a-z]{6}$/);
  assert.notEqual(newId('evt'), newId('evt'));
});
