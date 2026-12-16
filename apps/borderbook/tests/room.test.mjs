import test from 'node:test';
import assert from 'node:assert/strict';
import { roomFrom } from '../src/domain/room.ts';
import { ruleDays, tripDays, usedAt } from '../src/domain/counting.ts';
import { addDays } from '../src/domain/dates.ts';
import { TODAY, rule, trip } from './fixtures.mjs';

/**
 * Reference implementation, slow on purpose. For each stay length it builds the full union of real base days and the
 * stay's days, then checks every date of the stay with usedAt. roomFrom must agree with it everywhere.
 */
function bruteRoom(r, trips, start, today, horizon = 400) {
  const base = ruleDays(r, trips.filter((t) => !t.planned), today);
  for (let n = 1; n <= horizon; n += 1) {
    const stay = tripDays({ entry: start, exit: addDays(start, n - 1) }, r.travelMode, today);
    const union = [...new Set([...base, ...stay])].sort((a, b) => a - b);
    for (let i = 0; i < n; i += 1) {
      if (usedAt(r, union, addDays(start, i)) > r.limitDays) return n - 1;
    }
  }
  return null;
}

const ROLLING_180_90 = { window: { type: 'ROLLING', days: 180 } };

test('no trips, rolling 180 / limit 90, both days: the stay can run 90 days', () => {
  // Every stay day is still inside the window, so day k of the stay is used by k days: 90 fits, 91 does not.
  assert.equal(roomFrom(rule(ROLLING_180_90), [], TODAY, TODAY), 90);
  assert.equal(bruteRoom(rule(ROLLING_180_90), [], TODAY, TODAY), 90);
});

test('rolling 180 / 90 with 80 past days that roll off partly: exact answers by hand', () => {
  // Trip FR 10 Jun to 28 Aug 2026 is 80 days (21 in June + 31 in July + 28 in August), all counted (both days).
  const r = rule(ROLLING_180_90);
  const past = [trip('FR', '2026-06-10', '2026-08-28')];

  // Start 5 Dec 2026 (day k = days after the start). The window for date x starts at x - 179.
  //   k = 0 (5 Dec): window 9 Jun to 5 Dec holds all 80 past days, plus 1 stay day: 81.
  //   k >= 1: the window start is 9 Jun + k, so (k - 1) past days roll off while (k + 1) stay days are added.
  //           Used = (81 - k) + (k + 1) = 82, constant, until the past days are gone (k = 81).
  //   k >= 81: used = k + 1. Used reaches 90 at k = 89 and 91 at k = 90.
  // So the first failing stay length is 91 and the answer is 90.
  assert.equal(roomFrom(r, past, TODAY, TODAY), 90);
  assert.equal(bruteRoom(r, past, TODAY, TODAY), 90);

  // Start 1 Sep 2026 (day 244). Window start is 65 + k (6 Mar onwards), so all 80 past days stay in the window
  // for k <= 96. Used = 80 + (k + 1) = 81 + k. At k = 10 used is 91, so the first failing stay length is 11.
  // Answer: 10.
  assert.equal(roomFrom(r, past, '2026-09-01', TODAY), 10);
  assert.equal(bruteRoom(r, past, '2026-09-01', TODAY), 10);
});

test('limit reached already gives 0, and exactly at the limit gives 0', () => {
  const r = rule({ limitDays: 10, ...ROLLING_180_90 });
  // 20 days in the window already: one more day makes 21 > 10.
  assert.equal(roomFrom(r, [trip('FR', '2026-11-01', '2026-11-20')], TODAY, TODAY), 0);
  // Exactly 10 days in the window: one more day makes 11 > 10.
  assert.equal(roomFrom(r, [trip('FR', '2026-11-01', '2026-11-10')], TODAY, TODAY), 0);
  assert.equal(bruteRoom(r, [trip('FR', '2026-11-01', '2026-11-10')], TODAY, TODAY), 0);
});

test('limit 1 with no trips gives 1', () => {
  // One day uses 1 of 1. Two days would use 2 on the second day.
  assert.equal(roomFrom(rule({ limitDays: 1, ...ROLLING_180_90 }), [], TODAY, TODAY), 1);
});

test('calendar year: a stay can cross into the next year, where the window resets', () => {
  const r = rule({ limitDays: 183, window: { type: 'CALENDAR_YEAR' } });
  // Trip FR 1 Jan to 29 Jun 2026 is 180 days (151 to the end of May, plus 29), all in the 2026 window.
  const past = [trip('FR', '2026-01-01', '2026-06-29')];

  // Start 20 Dec 2026: 181 on 20 Dec, 182 on 21 Dec, 183 on 22 Dec, 184 on 23 Dec. Answer 3.
  assert.equal(roomFrom(r, past, '2026-12-20', TODAY), 3);
  assert.equal(bruteRoom(r, past, '2026-12-20', TODAY), 3);

  // Start 29 Dec 2026: 181, 182, 183 on 29, 30, 31 Dec. On 1 Jan 2027 the window resets, so the stay has used 1 day
  // in 2027. On date k >= 3 (k days after the start) the 2027 use is k - 2, which stays within 183 until k = 185.
  // Stay length 186 is the last that fits. Answer 186.
  assert.equal(roomFrom(r, past, '2026-12-29', TODAY), 186);
  assert.equal(bruteRoom(r, past, '2026-12-29', TODAY), 186);
});

test('fixed window: days after the window end do not count, so the room is not reached', () => {
  const r = rule({ limitDays: 5, window: { type: 'FIXED', start: '2026-12-01', end: '2026-12-10' } });
  // Start 8 Dec: only 8, 9 and 10 Dec are inside the window, so the most ever used is 3 of 5.
  assert.equal(roomFrom(r, [], '2026-12-08', TODAY), null);
  assert.equal(bruteRoom(r, [], '2026-12-08', TODAY), null);

  // Limit 2: stay length 3 uses 3 by 10 Dec. Answer 2.
  const tight = rule({ limitDays: 2, window: { type: 'FIXED', start: '2026-12-01', end: '2026-12-10' } });
  assert.equal(roomFrom(tight, [], '2026-12-08', TODAY), 2);
  assert.equal(bruteRoom(tight, [], '2026-12-08', TODAY), 2);
});

test('travel modes with no past days, limit 10 by hand', () => {
  // BOTH: stay of n uses n days at its end. Fits for n <= 10.
  // ARRIVAL: the last day is not counted, so n - 1 days at its end. Fits for n <= 11.
  // DEPARTURE: the first day is not counted, so n - 1 days at its end. Fits for n <= 11.
  // NEITHER: first and last days are not counted, so n - 2 days at its end. Fits for n <= 12.
  const base = { limitDays: 10, ...ROLLING_180_90 };
  assert.equal(roomFrom(rule({ ...base, travelMode: 'BOTH' }), [], TODAY, TODAY), 10);
  assert.equal(roomFrom(rule({ ...base, travelMode: 'ARRIVAL' }), [], TODAY, TODAY), 11);
  assert.equal(roomFrom(rule({ ...base, travelMode: 'DEPARTURE' }), [], TODAY, TODAY), 11);
  assert.equal(roomFrom(rule({ ...base, travelMode: 'NEITHER' }), [], TODAY, TODAY), 12);
});

test('travel modes agree with brute force when past trips share days with the stay', () => {
  const trips = [trip('FR', '2026-11-20', '2026-11-30'), trip('FR', '2026-12-03', '2026-12-08')];
  for (const travelMode of ['BOTH', 'ARRIVAL', 'DEPARTURE', 'NEITHER']) {
    const r = rule({ limitDays: 20, travelMode, ...ROLLING_180_90 });
    for (const start of ['2026-11-25', '2026-12-01', TODAY]) {
      assert.equal(roomFrom(r, trips, start, TODAY), bruteRoom(r, trips, start, TODAY), `${travelMode} from ${start}`);
    }
  }
});

test('planned trips are ignored, real trips with the same dates are not', () => {
  const r = rule({ limitDays: 5, ...ROLLING_180_90 });
  const planned = trip('FR', '2026-11-20', '2026-12-04', { planned: true });
  const real = trip('FR', '2026-11-20', '2026-12-04');
  assert.equal(roomFrom(r, [planned], TODAY, TODAY), 5);
  assert.equal(roomFrom(r, [real], TODAY, TODAY), 0);
  assert.equal(bruteRoom(r, [real], TODAY, TODAY), 0);
});

test('places not in the rule are ignored', () => {
  const r = rule({ limitDays: 5, places: ['FR'], ...ROLLING_180_90 });
  assert.equal(roomFrom(r, [trip('DE', '2026-11-20', '2026-12-04')], TODAY, TODAY), 5);
  assert.equal(roomFrom(r, [trip('FR', '2026-11-20', '2026-12-04')], TODAY, TODAY), 0);
});

test('an open trip in a rule place merges with the stay that starts on today, with no double count', () => {
  // Open trip FR from 1 Nov 2026 runs through today (5 Dec): 35 days (30 in November + 5 in December).
  // Start on 5 Dec, both days. Date k after the start uses 35 past days plus (k + 1) stay days, minus the shared
  // 5 Dec, so 35 + k. Used is at most 90 while k <= 55, so stay length 56 is the last that fits.
  const r = rule({ limitDays: 90, ...ROLLING_180_90 });
  const open = [trip('FR', '2026-11-01', null)];
  assert.equal(roomFrom(r, open, TODAY, TODAY), 56);
  assert.equal(bruteRoom(r, open, TODAY, TODAY), 56);
});

test('matches brute force across starts, windows and modes', () => {
  const trips = [
    trip('FR', '2026-01-10', '2026-02-20'),
    trip('ES', '2026-06-01', '2026-06-20'),
    trip('FR', '2026-10-05', '2026-10-25'),
    trip('FR', '2026-12-01', null),
  ];
  const rules = [
    rule({ limitDays: 60, travelMode: 'BOTH', ...ROLLING_180_90 }),
    rule({ limitDays: 40, travelMode: 'NEITHER', window: { type: 'ROLLING', days: 90 } }),
    rule({ limitDays: 100, travelMode: 'ARRIVAL', window: { type: 'CALENDAR_YEAR' } }),
    rule({ limitDays: 30, travelMode: 'DEPARTURE', window: { type: 'FIXED', start: '2026-03-01', end: '2026-11-30' } }),
  ];
  for (const r of rules) {
    for (const start of ['2026-02-01', '2026-07-15', '2026-12-05', '2026-12-28']) {
      assert.equal(roomFrom(r, trips, start, TODAY), bruteRoom(r, trips, start, TODAY), `${r.window.type} ${r.travelMode} ${start}`);
    }
  }
});

test('the horizon caps the search and a short horizon returns null when nothing fails', () => {
  const r = rule(ROLLING_180_90);
  assert.equal(roomFrom(r, [], TODAY, TODAY, 50), null);
  assert.equal(roomFrom(r, [], TODAY, TODAY, 400), 90);
});
