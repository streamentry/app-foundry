import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, build, handoverInput, incidentInput, noteInput } from './helpers.mjs';

const now = new Date(2026, 11, 12, 9, 0);
const KNOWN = ['Ana', 'Ben'];

test('no handovers gives no defaults', () => {
  assert.equal(d.handoverDefaults([], now, KNOWN), null);
  assert.equal(d.handoverDefaults([build(noteInput())], now, KNOWN), null);
});

test('only withdrawn handovers gives no defaults', () => {
  const gone = d.withdrawEntry(build(handoverInput({ place: 'Gone' })), 'Duplicate', new Date());
  assert.equal(d.handoverDefaults([gone], now, KNOWN), null);
});

test('the latest handover by occurredAt wins over an older one', () => {
  const missedInput = { result: 'missed', actualAt: null };
  const older = build(handoverInput({ ...missedInput, scheduledAt: at('2026-12-01T08:00:00.000Z'), place: 'Zeta school gate' }), { seq: 9 });
  const newer = build(handoverInput({ ...missedInput, scheduledAt: at('2026-12-04T08:00:00.000Z'), place: 'Home' }), { seq: 2 });
  assert.equal(d.handoverDefaults([older, newer], now, KNOWN).place, 'Home');
});

test('an equal occurredAt is broken by the higher seq', () => {
  const low = build(handoverInput({ place: 'A' }), { seq: 5 });
  const high = build(handoverInput({ place: 'B' }), { seq: 9 });
  assert.equal(d.handoverDefaults([high, low], now, KNOWN).place, 'B');
  assert.equal(d.handoverDefaults([low, high], now, KNOWN).place, 'B');
});

test('missed and cancelled handovers still give place and time', () => {
  const missed = build(handoverInput({
    scheduledAt: at('2026-12-04T17:15:00.000Z'), actualAt: null, result: 'missed', place: 'Library',
  }));
  const fromMissed = d.handoverDefaults([missed], now, KNOWN);
  assert.equal(fromMissed.place, 'Library');
  assert.equal(fromMissed.scheduledAt.getHours(), 17);
  assert.equal(fromMissed.scheduledAt.getMinutes(), 15);

  const cancelled = build(handoverInput({
    scheduledAt: at('2026-12-04T07:45:00.000Z'), actualAt: null, result: 'cancelled', cancelledBy: 'other', place: 'Park',
  }));
  const fromCancelled = d.handoverDefaults([cancelled], now, KNOWN);
  assert.equal(fromCancelled.place, 'Park');
  assert.equal(fromCancelled.scheduledAt.getHours(), 7);
  assert.equal(fromCancelled.scheduledAt.getMinutes(), 45);
});

test('the scheduled time is the wall clock at the entry own offset, on today local date', () => {
  const last = build(handoverInput({ scheduledAt: at('2026-12-10T10:30:00.000Z'), actualAt: null, result: 'missed', offsetMin: 420 }));
  const result = d.handoverDefaults([last], now, KNOWN);
  assert.equal(result.scheduledAt.getHours(), 17);
  assert.equal(result.scheduledAt.getMinutes(), 30);
  assert.equal(result.scheduledAt.toDateString(), now.toDateString());
});

test('children that are no longer known are dropped and the rest keep their order', () => {
  const last = build(handoverInput({ children: ['Ben', 'Ana', 'Cy'] }));
  assert.deepEqual(d.handoverDefaults([last], now, ['Ana', 'Ben']).children, ['Ben', 'Ana']);
  assert.deepEqual(d.handoverDefaults([last], now, []).children, []);
});

test('non-handover entries are ignored even when they are newer', () => {
  const handover = build(handoverInput({ place: 'School gate' }));
  const incident = build(incidentInput({ occurredAt: at('2026-12-05T20:00:00.000Z') }));
  assert.equal(d.handoverDefaults([incident, handover], now, KNOWN).place, 'School gate');
});
