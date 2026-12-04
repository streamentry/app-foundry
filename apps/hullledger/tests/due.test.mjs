import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  describeDate, describeExpiry, describeHours, expiryStatus, headline, summarizeFleet, summarizeVessel,
} from '../src/domain/due.ts';
import { makeServiceItem } from '../src/domain/vessel.ts';
import { entry, kit, oil, paint, reading, vessel } from './fixtures.mjs';

const records = (extra) => ({ vessels: [vessel], readings: [], items: [oil, paint], entries: [], equipment: [], checklist: [], ...extra });
const svc = (summary, id) => summary.services.find((s) => s.item.id === id);

test('months-only item counts from the last service date', () => {
  const s = svc(summarizeVessel(vessel, records({ entries: [entry('e1', 'i2', '2025-01-10', null)] }), '2026-12-04'), 'i2');
  assert.equal(s.dueDate, '2027-01-10');
  assert.equal(s.status, 'ahead');
  assert.equal(s.driver, 'date');
  assert.equal(s.hoursGap, 'no-interval');
  assert.equal(describeDate(s), 'Due in 37 days');
});

test('whichever comes first: hours win when the date is far away', () => {
  const r = records({
    entries: [entry('e1', 'i1', '2026-10-01', 400)],
    readings: [reading('r1', '2026-11-20', 495)],
  });
  const s = svc(summarizeVessel(vessel, r, '2026-12-04'), 'i1');
  assert.equal(s.dueDate, '2027-10-01');
  assert.equal(s.hoursLeft, 50);
  assert.equal(s.dueAtMeter, 5000);
  assert.equal(s.status, 'soon');
  assert.equal(s.driver, 'hours');
  assert.equal(headline(s), '5.0 h left · at 500.0 h');
});

test('whichever comes first: the date wins when hours are low', () => {
  const r = records({ entries: [entry('e1', 'i1', '2025-11-01', 400)], readings: [reading('r1', '2026-11-20', 410)] });
  const s = svc(summarizeVessel(vessel, r, '2026-12-04'), 'i1');
  assert.equal(s.status, 'overdue');
  assert.equal(s.driver, 'date');
  assert.equal(headline(s), 'Overdue by 33 days');
});

test('hours past the interval are overdue, exactly at it is due now', () => {
  const over = svc(summarizeVessel(vessel, records({ entries: [entry('e1', 'i1', '2026-10-01', 400)], readings: [reading('r1', '2026-11-01', 503.5)] }), '2026-12-04'), 'i1');
  assert.equal(over.status, 'overdue');
  assert.equal(describeHours(over), 'Over by 3.5 h · at 500.0 h');
  const now = svc(summarizeVessel(vessel, records({ entries: [entry('e1', 'i1', '2026-10-01', 400)], readings: [reading('r1', '2026-11-01', 500)] }), '2026-12-04'), 'i1');
  assert.equal(now.hoursLeft, 0);
  assert.equal(now.status, 'soon');
});

test('hours count across a meter reset', () => {
  const r = records({
    entries: [entry('e1', 'i1', '2026-06-01', 950)],
    readings: [reading('r1', '2026-07-01', 990), reading('r2', '2026-07-01', 0, { meterReset: true }), reading('r3', '2026-08-01', 30)],
  });
  const s = svc(summarizeVessel(vessel, r, '2026-12-04'), 'i1');
  assert.equal(s.hoursLeft, 300); // 100 h interval − (40 h old meter + 30 h new meter)
  assert.equal(s.dueAtMeter, 600);
});

test('missing data is explained, not guessed', () => {
  const none = svc(summarizeVessel(vessel, records({}), '2026-12-04'), 'i1');
  assert.equal(none.status, 'none');
  assert.equal(none.hoursGap, 'no-service');
  assert.equal(headline(none), 'Log the last service to start counting');
  const noHours = svc(summarizeVessel(vessel, records({ entries: [entry('e1', 'i1', '2026-11-01', null)] }), '2026-12-04'), 'i1');
  assert.equal(noHours.hoursGap, 'no-hours-at-last');
  assert.equal(noHours.status, 'ahead');
  const blank = makeServiceItem({ ...oil, id: 'i3', intervalMonths: null, intervalHours: null });
  assert.equal(headline(svc(summarizeVessel(vessel, records({ items: [blank] }), '2026-12-04'), 'i3')), 'No interval set');
});

test('service totals use integer cents; overdue sorts first', () => {
  const r = records({ entries: [
    entry('e1', 'i2', '2026-06-01', null, { costMinor: 12050, doneBy: 'yard' }),
    entry('e2', 'i1', '2024-06-01', null, { costMinor: 4999 }),
    entry('e3', 'i1', '2024-01-01', null, { costMinor: 1 }),
  ] });
  const [first, second] = summarizeVessel(vessel, r, '2026-12-04').services;
  assert.equal(first.item.id, 'i1');
  assert.equal(first.spentMinor, 5000);
  assert.equal(first.entryCount, 2);
  assert.equal(second.spentMinor, 12050);
});

test('equipment expiry status and wording from owner dates', () => {
  assert.equal(expiryStatus('2026-12-03', '2026-12-04'), 'expired');
  assert.equal(expiryStatus('2026-12-04', '2026-12-04'), 'expiring');
  assert.equal(expiryStatus('2027-02-02', '2026-12-04'), 'expiring');
  assert.equal(expiryStatus('2027-02-03', '2026-12-04'), 'current');
  assert.equal(describeExpiry({ daysLeft: -1 }), 'Expired 1 day ago');
  assert.equal(describeExpiry({ daysLeft: 0 }), 'Expires today');
  const [summary] = summarizeFleet(records({ equipment: [kit('q1', '2027-06-01'), kit('q2', '2026-11-01')], entries: [entry('e1', 'i1', '2025-01-01', null)] }), '2026-12-04');
  assert.deepEqual(summary.equipment.map((e) => e.item.id), ['q2', 'q1']);
  assert.equal(summary.attention, 2);
});
