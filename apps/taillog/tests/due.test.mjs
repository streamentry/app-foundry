import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeDue, dueFormulas, dueForAircraft, dueLines, dueSpoken, dueWhen, hoursText, daysText, makeAircraft, makeItem, rankDue,
  STARTER_ITEMS, unsetText,
} from '../src/domain/index.ts';

const leads = { leadTenths: 100, leadDays: 30 };
const base = {
  id: 'i1', aircraftId: 'a1', name: 'Oil change', intervalTenths: 500, intervalMonths: null, endOfMonth: false,
  lastDoneDate: null, lastDoneTenths: 12000, starter: false, notes: '',
};
const item = (over = {}) => makeItem({ ...base, ...over });

test('hours limit: next hours = last tach + interval, remaining counts down', () => {
  const d = computeDue(item(), 12430, '2026-12-05', leads);
  assert.equal(d.hours.dueTenths, 12500);
  assert.equal(d.hours.remainingTenths, 70);
  assert.equal(d.status, 'soon');
  assert.equal(d.binding, 'hours');
  assert.equal(d.date, null);
});

test('hours thresholds are inclusive at the lead and overdue only past zero', () => {
  const at = (tach) => computeDue(item(), tach, '2026-12-05', leads).status;
  assert.equal(at(12300), 'ok'); // 200 remaining
  assert.equal(at(12399), 'ok'); // 101
  assert.equal(at(12400), 'soon'); // exactly 10.0 hr
  assert.equal(at(12500), 'soon'); // 0.0 hr left is due now, not yet over
  assert.equal(at(12501), 'overdue'); // 0.1 hr over
});

test('date thresholds are inclusive at the lead; the due day itself is not overdue', () => {
  const it = item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 12, endOfMonth: true, lastDoneDate: '2026-03-15' });
  const at = (today) => computeDue(it, 0, today, leads);
  assert.equal(at('2026-12-05').date.dueDate, '2027-03-31');
  assert.equal(at('2027-02-28').status, 'ok'); // 31 days
  assert.equal(at('2027-03-01').status, 'soon'); // 30 days
  assert.equal(at('2027-03-31').status, 'soon'); // today
  assert.equal(at('2027-04-01').status, 'overdue'); // 1 day over
  assert.equal(at('2027-03-01').date.remainingDays, 30);
  assert.equal(at('2027-04-01').date.remainingDays, -1);
});

test('end-of-month due dates across month ends and leap years feed the status', () => {
  const jan31 = item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 1, endOfMonth: true, lastDoneDate: '2026-01-31' });
  assert.equal(computeDue(jan31, 0, '2026-02-01', leads).date.dueDate, '2026-02-28');
  const leap = item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 1, endOfMonth: true, lastDoneDate: '2024-01-31' });
  assert.equal(computeDue(leap, 0, '2024-02-01', leads).date.dueDate, '2024-02-29');
  const plain = item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 12, endOfMonth: false, lastDoneDate: '2023-02-28' });
  assert.equal(computeDue(plain, 0, '2023-03-01', leads).date.dueDate, '2024-02-28');
});

test('the limit that comes first binds, by severity then by margin', () => {
  const both = (over, tach, today) => computeDue(item({ intervalMonths: 12, lastDoneDate: '2026-03-15', ...over }), tach, today, leads);
  // hours ok (800 left) but 10 days left -> calendar binds
  const a = both({}, 11700, '2027-03-05');
  assert.equal(a.hours.status, 'ok');
  assert.equal(a.date.remainingDays, 10);
  assert.equal(a.binding, 'date');
  assert.equal(a.status, 'soon');
  // hours overdue beats a soon date
  const b = both({}, 12600, '2027-03-05');
  assert.equal(b.hours.status, 'overdue');
  assert.equal(b.binding, 'hours');
  assert.equal(b.status, 'overdue');
  // both soon: 50/100 = 0.50 for hours, 20/30 = 0.67 for days -> hours
  const c = both({}, 12450, '2027-02-23');
  assert.equal(c.date.remainingDays, 20);
  assert.equal(c.binding, 'hours');
  // both soon: 90/100 = 0.90 vs 6/30 = 0.2 -> date
  const d = both({}, 12410, '2027-03-09');
  assert.equal(d.date.remainingDays, 6);
  assert.equal(d.binding, 'date');
});

test('a custom lead changes the status, and a zero lead never divides by zero', () => {
  const wide = computeDue(item(), 12000, '2026-12-05', { leadTenths: 600, leadDays: 30 });
  assert.equal(wide.status, 'soon'); // 500 remaining <= 600
  const none = computeDue(item(), 12499, '2026-12-05', { leadTenths: 0, leadDays: 0 });
  assert.equal(none.status, 'ok');
  assert.ok(Number.isFinite(none.urgency));
});

test('items that cannot be computed say what is missing', () => {
  const noInterval = computeDue(item({ intervalTenths: null, lastDoneTenths: null }), 0, '2026-12-05', leads);
  assert.equal(noInterval.status, 'unset');
  assert.equal(noInterval.noInterval, true);
  assert.equal(unsetText(noInterval), "Set an interval to see when it's due");
  const noLast = computeDue(item({ lastDoneTenths: null }), 0, '2026-12-05', leads);
  assert.equal(noLast.status, 'unset');
  assert.deepEqual(noLast.needsLastDone, ['hours']);
  assert.match(unsetText(noLast), /tach at last done/);
  const partial = computeDue(item({ intervalMonths: 12, lastDoneDate: null }), 12000, '2026-12-05', leads);
  assert.equal(partial.binding, 'hours');
  assert.deepEqual(partial.needsLastDone, ['date']);
});

test('ranking: overdue, soon, ok, unset; most urgent first inside a group', () => {
  const plane = makeAircraft({
    id: 'a1', tail: 'N123AB', makeModel: '', serial: '', engineNote: '', tachTenths: 12400, tachDate: '2026-12-05', leadTenths: 100, leadDays: 30,
  });
  const mk = (id, over) => item({ id, name: id, ...over });
  const items = [
    mk('ok', { lastDoneTenths: 12000, intervalTenths: 1000 }), // 600 left
    mk('unset', { intervalTenths: null, lastDoneTenths: null }),
    mk('soon-b', { lastDoneTenths: 12000, intervalTenths: 480 }), // 80 left
    mk('soon-a', { lastDoneTenths: 12000, intervalTenths: 420 }), // 20 left
    mk('over', { lastDoneTenths: 12000, intervalTenths: 300 }), // 100 over
  ];
  const ranked = dueForAircraft(plane, items, '2026-12-05').map((d) => d.item.id);
  assert.deepEqual(ranked, ['over', 'soon-a', 'soon-b', 'ok', 'unset']);
  assert.deepEqual(rankDue([]), []);
});

test('wording shows remaining, not elapsed', () => {
  const d = computeDue(item({ intervalMonths: 12, endOfMonth: true, lastDoneDate: '2026-03-15' }), 12430, '2027-03-01', leads);
  assert.equal(hoursText(d.hours), '7.0 hr left');
  assert.equal(daysText(d.date), '30 days left');
  assert.deepEqual(dueLines(d), ['7.0 hr left', '30 days left']);
  assert.equal(dueWhen(d), 'at 1,250.0 hr · on 2027-03-31');
  assert.match(dueSpoken(d), /due soon\. 7\.0 hr left, 30 days left\. hours limit comes first/);
  const over = computeDue(item(), 12521, '2026-12-05', leads);
  assert.equal(hoursText(over.hours), '2.1 hr over');
  const today = computeDue(item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 1, lastDoneDate: '2026-11-05' }), 0, '2026-12-05', leads);
  assert.equal(daysText(today.date), 'Due today');
  const one = computeDue(item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 1, lastDoneDate: '2026-11-06' }), 0, '2026-12-05', leads);
  assert.equal(daysText(one.date), '1 day left');
});

test('starter items are editable starting points that pass validation', () => {
  assert.equal(STARTER_ITEMS.length, 5);
  for (const s of STARTER_ITEMS) {
    const made = makeItem({
      id: s.key, aircraftId: 'a1', name: s.name, intervalTenths: s.intervalTenths, intervalMonths: s.intervalMonths,
      endOfMonth: s.endOfMonth, lastDoneDate: null, lastDoneTenths: null, starter: true, notes: '',
    });
    assert.equal(made.starter, true);
  }
  const by = Object.fromEntries(STARTER_ITEMS.map((s) => [s.key, s]));
  assert.equal(by.oil.intervalTenths, 500);
  assert.equal(by.annual.intervalMonths, 12);
  assert.equal(by.annual.endOfMonth, true);
  assert.equal(by.elt.intervalMonths, null);
  assert.equal(by.transponder.intervalMonths, 24);
  assert.equal(by.pitot.intervalMonths, 24);
});

test('formulas show the substituted values for hand checking', () => {
  const d = computeDue(item({ intervalMonths: 12, endOfMonth: true, lastDoneDate: '2026-03-15', lastDoneTenths: 11000 }), 11200, '2026-12-05', leads);
  assert.deepEqual(dueFormulas(d), [
    'Next hours = last done 1,100.0 hr + interval 50.0 hr = 1,150.0 hr',
    'Next date = 2026-03-15 + 12 months, moved to the end of that month = 2027-03-31',
  ]);
  const one = computeDue(item({ intervalTenths: null, lastDoneTenths: null, intervalMonths: 1, lastDoneDate: '2026-01-31' }), 0, '2026-02-01', leads);
  assert.deepEqual(dueFormulas(one), ['Next date = 2026-01-31 + 1 month = 2026-02-28']);
  assert.deepEqual(dueFormulas(computeDue(item({ intervalTenths: null, lastDoneTenths: null }), 0, '2026-12-05', leads)), []);
});
