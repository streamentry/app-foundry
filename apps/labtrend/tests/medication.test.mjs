import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, med } from './fixtures.mjs';

test('a valid medication is accepted and its doses are sorted', () => {
  const m = d.makeMedication({ ...med, doses: [{ id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, ...med.doses] });
  assert.deepEqual(m.doses.map((x) => x.id), ['d1', 'd2']);
  assert.equal(m.startDate, '2026-01-05');
});

test('medication validation rejects bad dates, doses and names', () => {
  assert.throws(() => d.makeMedication({ ...med, endDate: '2026-01-04' }), /before the start/);
  assert.throws(() => d.makeMedication({ ...med, startDate: '2026-01-06' }), /first dose must be dated/);
  assert.throws(() => d.makeMedication({ ...med, doses: [] }), RangeError);
  assert.throws(() => d.makeMedication({ ...med, doses: [...med.doses, { id: 'd2', date: '2026-01-05', mantissa: 1, decimals: 0 }] }), /one dose/i);
  assert.throws(() => d.makeMedication({ ...med, name: '  ' }), /required/);
  assert.throws(() => d.makeMedication({ ...med, doseUnit: '' }), /required/);
  assert.throws(() => d.makeMedication({ ...med, doses: [{ id: 'd1', date: '2026-01-05', mantissa: 0, decimals: 0 }] }), RangeError);
  assert.throws(() => d.makeMedication({ ...med, doses: [{ id: 'd1', date: '2026-01-05', mantissa: 5, decimals: 4 }] }), RangeError);
  assert.throws(() => d.makeMedication({ ...med, id: 'bad id!' }), RangeError);
});

test('state is Active until an end date has arrived', () => {
  assert.equal(d.medicationState(med, TODAY), 'active');
  assert.equal(d.medicationState({ endDate: '2026-12-05' }, TODAY), 'stopped');
  assert.equal(d.medicationState({ endDate: '2026-12-04' }, TODAY), 'stopped');
  assert.equal(d.medicationState({ endDate: '2026-12-06' }, TODAY), 'active');
});

test('a dose change adds a dated step to an active medication', () => {
  const next = d.addDoseStep(med, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, TODAY);
  assert.equal(next.doses.length, 2);
  assert.equal(d.lastDose(next).mantissa, 1000);
  assert.equal(med.doses.length, 1, 'the original is not changed');
});

test('invalid dose changes are rejected', () => {
  assert.throws(() => d.addDoseStep(med, { id: 'd2', date: '2026-01-04', mantissa: 5, decimals: 0 }, TODAY), /before the start/);
  assert.throws(() => d.addDoseStep(med, { id: 'd2', date: '2026-01-05', mantissa: 5, decimals: 0 }, TODAY), /one dose/i);
  assert.throws(() => d.addDoseStep({ ...med, endDate: '2026-06-01' }, { id: 'd2', date: '2026-03-01', mantissa: 5, decimals: 0 }, TODAY), /Resume/);
});

test('a future last day is still active, so the dose can change', () => {
  const future = { ...med, endDate: '2026-12-31' };
  assert.equal(d.medicationState(future, TODAY), 'active');
  const next = d.addDoseStep(future, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, TODAY);
  assert.equal(next.doses.length, 2);
  assert.throws(() => d.addDoseStep({ ...med, endDate: TODAY }, { id: 'd2', date: '2026-03-01', mantissa: 5, decimals: 0 }, TODAY), /Resume/);
});

test('stop: valid once, never twice, never before the start or the last change', () => {
  const stopped = d.stopMedication(med, '2026-06-01');
  assert.equal(stopped.endDate, '2026-06-01');
  assert.throws(() => d.stopMedication(stopped, '2026-07-01'), /already stopped/);
  assert.throws(() => d.stopMedication(med, '2026-01-04'), /before the start/);
  const changed = d.addDoseStep(med, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, TODAY);
  assert.throws(() => d.stopMedication(changed, '2026-02-01'), /before the last dose/);
  assert.equal(d.stopMedication(changed, '2026-03-01').endDate, '2026-03-01');
});

test('resume: only a stopped medication, and it clears the end date', () => {
  const stopped = d.stopMedication(med, '2026-06-01');
  assert.equal(d.resumeMedication(stopped).endDate, null);
  assert.throws(() => d.resumeMedication(med), /already active/);
});

test('doseOn gives the dose in force on a date', () => {
  const m = d.addDoseStep(med, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, TODAY);
  assert.equal(d.doseOn(m, '2025-01-01').mantissa, 500);
  assert.equal(d.doseOn(m, '2026-02-28').mantissa, 500);
  assert.equal(d.doseOn(m, '2026-03-01').mantissa, 1000);
  assert.equal(d.doseOn(m, TODAY).mantissa, 1000);
});

test('events list every start, dose change and stop, oldest first', () => {
  const a = d.stopMedication(d.addDoseStep(med, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }, TODAY), '2026-06-01');
  const b = { ...med, id: 'm2', name: 'Atorvastatin', doses: [{ id: 'd9', date: '2026-03-01', mantissa: 20, decimals: 0 }], startDate: '2026-03-01' };
  const events = d.medicationEvents([a, b]);
  assert.deepEqual(events.map((e) => `${e.date} ${e.kind} ${e.name}`), [
    '2026-01-05 start Metformin', '2026-03-01 start Atorvastatin', '2026-03-01 dose Metformin', '2026-06-01 stop Metformin',
  ]);
  assert.equal(events[3].doseMantissa, null);
});

test('active medications sort before stopped ones', () => {
  const stopped = { ...med, id: 'm2', name: 'Aaa', endDate: '2026-02-01' };
  assert.deepEqual(d.sortedMedications([stopped, med], TODAY).map((m) => m.id), ['m1', 'm2']);
});
