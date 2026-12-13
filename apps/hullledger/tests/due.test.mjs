import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  describeDate, describeExpiry, describeHours, expiryStatus, headline, nextUp, summarizeFleet, summarizeVessel,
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

test('next up is null when nothing is overdue, due soon, expired or expiring', () => {
  const r = records({ entries: [entry('e1', 'i1', '2026-11-20', 400)], equipment: [kit('q1', '2027-06-01')] });
  assert.equal(nextUp(summarizeVessel(vessel, r, '2026-12-04')), null);
});

test('next up: expired equipment beats a service that is only due soon', () => {
  // Oil due 2027-01-01 is 28 days away (due soon); the flares expired on 2026-11-01.
  const r = records({ entries: [entry('e1', 'i1', '2026-01-01', null)], equipment: [kit('q1', '2026-11-01')] });
  const up = nextUp(summarizeVessel(vessel, r, '2026-12-04'));
  assert.equal(up.kind, 'equipment');
  assert.equal(up.equipment.item.id, 'q1');
  assert.equal(up.others, 1);
});

test('next up: overdue service ranks against expired equipment by days', () => {
  // Oil overdue by 33 days (due 2026-11-01); flares expired 16 days ago.
  const r = records({ entries: [entry('e1', 'i1', '2025-11-01', null)], equipment: [kit('q1', '2026-11-20')] });
  const up = nextUp(summarizeVessel(vessel, r, '2026-12-04'));
  assert.equal(up.kind, 'service');
  assert.equal(up.service.item.id, 'i1');
  assert.equal(up.others, 1);

  // Flares expired 64 days ago now beat the service overdue by 33 days.
  const r2 = records({ entries: [entry('e1', 'i1', '2025-11-01', null)], equipment: [kit('q1', '2026-10-01')] });
  const up2 = nextUp(summarizeVessel(vessel, r2, '2026-12-04'));
  assert.equal(up2.kind, 'equipment');
  assert.equal(up2.equipment.item.id, 'q1');
});

test('next up: others counts every other candidate across both lists', () => {
  const r = records({
    entries: [entry('e1', 'i1', '2025-11-01', null), entry('e2', 'i2', '2024-11-01', null)],
    equipment: [kit('q1', '2026-11-20', { label: 'Zodiac' }), kit('q2', '2026-12-10', { label: 'Ansul' })],
  });
  const up = nextUp(summarizeVessel(vessel, r, '2026-12-04'));
  assert.equal(up.kind, 'service');
  assert.equal(up.service.item.id, 'i2');
  assert.equal(up.others, 3);
});

test('next up: ties in tier and days fall back to the name', () => {
  const r = records({
    equipment: [kit('q1', '2026-11-01', { label: 'Zodiac' }), kit('q2', '2026-11-01', { label: 'Ansul' })],
  });
  const up = nextUp(summarizeVessel(vessel, r, '2026-12-04'));
  assert.equal(up.kind, 'equipment');
  assert.equal(up.equipment.item.id, 'q2');
  assert.equal(up.others, 1);
});

test('next up does not mutate its input', () => {
  const r = records({ equipment: [kit('q2', '2026-11-01', { label: 'Zodiac' }), kit('q1', '2026-11-01', { label: 'Ansul' })] });
  const summary = summarizeVessel(vessel, r, '2026-12-04');
  const before = summary.equipment.map((e) => e.item.id);
  nextUp(summary);
  assert.deepEqual(summary.equipment.map((e) => e.item.id), before);
});
