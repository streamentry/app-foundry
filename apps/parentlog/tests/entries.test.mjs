import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, build, expenseInput, handoverInput, incidentInput, noteInput, NOW, settings } from './helpers.mjs';

test('a handover 12 minutes after the scheduled time is late by 12 whole minutes', () => {
  const h = build(handoverInput());
  assert.equal(h.outcome, 'LATE');
  assert.equal(h.lateMinutes, 12);
  assert.equal(d.handoverLabel(h), '12 min late');
  assert.equal(h.occurredAt, '2026-12-05T08:12:00.000Z');
});

test('seconds are ignored and early arrival is never negative', () => {
  const h = build(handoverInput({ scheduledAt: at('2026-12-05T08:00:59.000Z'), actualAt: at('2026-12-05T08:01:30.000Z') }));
  assert.equal(h.lateMinutes, 1);
  const early = build(handoverInput({ actualAt: at('2026-12-05T07:50:00.000Z') }));
  assert.equal(early.lateMinutes, 0);
  assert.equal(early.outcome, 'ON_TIME');
  assert.equal(d.handoverLabel(early), 'On time');
});

test('grace minutes decide the outcome and default to zero', () => {
  const ten = build(handoverInput({ actualAt: at('2026-12-05T08:10:00.000Z') }), { grace: 10 });
  assert.equal(ten.outcome, 'ON_TIME');
  assert.equal(ten.lateMinutes, 10);
  assert.equal(ten.graceMinutes, 10);
  const eleven = build(handoverInput({ actualAt: at('2026-12-05T08:11:00.000Z') }), { grace: 10 });
  assert.equal(eleven.outcome, 'LATE');
  assert.equal(build(handoverInput({ actualAt: at('2026-12-05T08:01:00.000Z') })).outcome, 'LATE');
  assert.equal(d.DEFAULT_SETTINGS.graceMinutes, 0);
  assert.equal(d.DEFAULT_SETTINGS.otherShareBps, null);
});

test('missed and cancelled handovers follow their own rules', () => {
  const missed = build(handoverInput({ result: 'missed', actualAt: null }));
  assert.equal(missed.outcome, 'MISSED');
  assert.equal(missed.occurredAt, missed.scheduledAt);
  assert.equal(missed.lateMinutes, 0);
  assert.throws(() => build(handoverInput({ result: 'missed' })), /no actual time/);
  const cancelled = build(handoverInput({ result: 'cancelled', actualAt: null, cancelledBy: 'other' }));
  assert.equal(cancelled.outcome, 'CANCELLED_AHEAD');
  assert.equal(cancelled.cancelledBy, 'other');
  assert.throws(() => build(handoverInput({ result: 'cancelled', actualAt: null })), /who cancelled/);
  assert.throws(() => build(handoverInput({ actualAt: null })), /actual time/);
});

test('times too far ahead are rejected, scheduled times may be later', () => {
  assert.throws(() => build(incidentInput({ occurredAt: at('2026-12-09T12:00:00.000Z') })), /ahead/);
  assert.doesNotThrow(() => build(handoverInput({ result: 'cancelled', actualAt: null, cancelledBy: 'me', scheduledAt: at('2026-12-20T08:00:00.000Z') })));
  assert.throws(() => build(noteInput({ occurredAt: new Date('nope') })), /valid time/);
});

test('text limits and control characters', () => {
  assert.doesNotThrow(() => build(incidentInput({ text: 'a'.repeat(500) })));
  assert.throws(() => build(incidentInput({ text: 'a'.repeat(501) })), /500/);
  assert.throws(() => build(incidentInput({ text: '   ' })), /what happened/i);
  const clean = build(incidentInput({ text: 'Line one\r\nLine\u0007 two' }));
  assert.equal(clean.text, 'Line one\nLine two');
  assert.throws(() => build(handoverInput({ place: 'p'.repeat(61) })), /60/);
});

test('children are limited, unique and free of commas', () => {
  assert.deepEqual(build(noteInput({ children: ['Ana', 'B'] })).children, ['Ana', 'B']);
  assert.throws(() => build(noteInput({ children: ['Ana', 'ana'] })), /different/);
  assert.throws(() => build(noteInput({ children: ['A,B'] })), /commas/);
  assert.throws(() => build(noteInput({ children: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })), /At most 6/);
});

test('expense validation rejects zero amounts and shares over 100 percent', () => {
  assert.throws(() => build(expenseInput({ amountMinor: 0 })), /more than zero/);
  assert.throws(() => build(expenseInput({ amountMinor: 1.5 })), /more than zero/);
  assert.throws(() => build(expenseInput({ otherShareBps: 10001 })), /between 0 and 100/);
  assert.equal(build(expenseInput()).reimbursement, 'OWED');
});

test('editing records a revision, keeps the original and the creation time', () => {
  const e = build(incidentInput());
  const later = new Date('2026-12-06T09:00:00Z');
  const r1 = d.applyEdit(e, incidentInput({ text: 'Pickup moved by one hour.', offsetMin: 0 }), later);
  assert.equal(r1.changed, true);
  assert.equal(r1.entry.createdAt, e.createdAt);
  assert.equal(r1.entry.seq, e.seq);
  assert.equal(r1.entry.revisions.length, 1);
  assert.deepEqual(r1.entry.revisions[0], { n: 1, at: later.toISOString(), changes: [{ field: 'text', before: 'Pickup moved without notice.', after: 'Pickup moved by one hour.' }] });
  const r2 = d.applyEdit(r1.entry, incidentInput({ text: 'Pickup moved by two hours.', category: 'communication' }), new Date('2026-12-07T09:00:00Z'));
  assert.equal(r2.entry.revisions.length, 2);
  assert.deepEqual(r2.entry.revisions[1].changes.map((c) => c.field), ['category', 'text']);
  assert.equal(d.originalValues(r2.entry).text, 'Pickup moved without notice.');
  assert.equal(d.originalValues(r2.entry).category, 'schedule');
});

test('an edit that changes nothing writes nothing', () => {
  const e = build(incidentInput());
  const result = d.applyEdit(e, incidentInput(), new Date());
  assert.equal(result.changed, false);
  assert.equal(result.entry, e);
});

test('editing a handover time recomputes lateness and records the outcome change', () => {
  const e = build(handoverInput({ actualAt: at('2026-12-05T08:00:00.000Z') }));
  assert.equal(e.outcome, 'ON_TIME');
  const r = d.applyEdit(e, handoverInput({ actualAt: at("2026-12-05T08:30:00.000Z"), offsetMin: 0 }), new Date());
  assert.equal(r.entry.lateMinutes, 30);
  assert.equal(r.entry.outcome, 'LATE');
  assert.deepEqual(r.entry.revisions[0].changes.map((c) => c.field), ['actualAt', 'outcome']);
});

test('the stored offset is kept when the time is unchanged', () => {
  const e = build(incidentInput({ offsetMin: 120 }));
  const r = d.applyEdit(e, incidentInput({ text: 'Changed.', offsetMin: -300 }), new Date());
  assert.equal(r.entry.utcOffsetMin, 120);
});

test('withdrawn entries and type changes cannot be edited', () => {
  const e = d.withdrawEntry(build(noteInput()), 'Wrong child', new Date());
  assert.throws(() => d.applyEdit(e, noteInput({ text: 'x' }), new Date()), /withdrawn/);
  assert.throws(() => d.applyEdit(build(noteInput()), incidentInput(), new Date()), /type/);
});

test('every valid reimbursement step is allowed and every other step is refused', () => {
  const all = d.REIMBURSEMENTS;
  const allowed = new Set(['OWED>REQUESTED', 'REQUESTED>SETTLED', 'REQUESTED>DISPUTED', 'DISPUTED>SETTLED', 'DISPUTED>WAIVED']);
  for (const from of all) {
    for (const to of all) {
      const ok = allowed.has(`${from}>${to}`);
      if (ok) assert.doesNotThrow(() => d.assertReimbursementTransition(from, to), `${from}>${to}`);
      else assert.throws(() => d.assertReimbursementTransition(from, to), RangeError, `${from}>${to}`);
    }
  }
});

test('reimbursement steps are recorded as revisions and need an open expense', () => {
  const e = build(expenseInput());
  const requested = d.transitionReimbursement(e, 'REQUESTED', new Date('2026-12-06T10:00:00Z'));
  assert.equal(requested.reimbursement, 'REQUESTED');
  assert.deepEqual(requested.revisions[0].changes, [{ field: 'reimbursement', before: 'OWED', after: 'REQUESTED' }]);
  assert.throws(() => d.transitionReimbursement(e, 'SETTLED', new Date()), /owed to settled/);
  assert.throws(() => d.transitionReimbursement(build(noteInput()), 'REQUESTED', new Date()), /expense/);
  const gone = d.withdrawEntry(e, 'Duplicate', new Date());
  assert.throws(() => d.transitionReimbursement(gone, 'REQUESTED', new Date()), /withdrawn/);
});

test('a settled expense locks amount, payer and split but allows a description fix', () => {
  let e = build(expenseInput());
  e = d.transitionReimbursement(d.transitionReimbursement(e, 'REQUESTED', new Date()), 'SETTLED', new Date());
  assert.throws(() => d.applyEdit(e, expenseInput({ amountMinor: 20000 }), new Date()), /settled or waived/);
  assert.throws(() => d.applyEdit(e, expenseInput({ paidBy: 'other' }), new Date()), /settled or waived/);
  assert.throws(() => d.applyEdit(e, expenseInput({ otherShareBps: 4000 }), new Date()), /settled or waived/);
  const ok = d.applyEdit(e, expenseInput({ description: 'Trip fee (museum)' }), new Date());
  assert.equal(ok.entry.reimbursement, 'SETTLED');
  assert.equal(ok.entry.revisions.length, 3);
});

test('editing an open expense keeps its reimbursement status', () => {
  const e = d.transitionReimbursement(build(expenseInput()), 'REQUESTED', new Date());
  const r = d.applyEdit(e, expenseInput({ amountMinor: 12000 }), new Date());
  assert.equal(r.entry.reimbursement, 'REQUESTED');
  assert.equal(r.entry.amountMinor, 12000);
  assert.deepEqual(r.entry.revisions[1].changes, [{ field: 'amount', before: '100.00', after: '120.00' }]);
});

test('withdrawing needs a reason, keeps the entry and cannot be repeated', () => {
  const e = build(noteInput());
  assert.throws(() => d.withdrawEntry(e, '  ', NOW), /reason/i);
  const w = d.withdrawEntry(e, ' Logged on the wrong day ', NOW);
  assert.deepEqual(w.withdrawn, { at: NOW.toISOString(), reason: 'Logged on the wrong day' });
  assert.equal(w.text, e.text);
  assert.throws(() => d.withdrawEntry(w, 'again', NOW), /already/);
});

test('entry numbers are never reused', () => {
  assert.deepEqual(d.takeSeq({ nextSeq: 7 }), { seq: 7, counters: { nextSeq: 8 } });
  assert.deepEqual(d.mergeCounters({ nextSeq: 12 }, { nextSeq: 5 }), { nextSeq: 12 });
  assert.deepEqual(d.mergeCounters({ nextSeq: 3 }, { nextSeq: 9 }), { nextSeq: 9 });
  assert.throws(() => d.makeCounters({ nextSeq: 0 }), RangeError);
});

test('settings are validated and the label falls back', () => {
  const s = d.makeSettings({ ...d.DEFAULT_SETTINGS, otherParentLabel: '   ', children: ['Ana'], graceMinutes: 15, otherShareBps: 6000 });
  assert.equal(s.otherParentLabel, 'Other parent');
  assert.throws(() => d.makeSettings({ ...d.DEFAULT_SETTINGS, graceMinutes: -1 }), /Grace/);
  assert.throws(() => d.makeSettings({ ...d.DEFAULT_SETTINGS, graceMinutes: 241 }), /Grace/);
  assert.throws(() => d.makeSettings({ ...d.DEFAULT_SETTINGS, currency: 'usd' }), /currency/);
  assert.throws(() => d.makeSettings({ ...d.DEFAULT_SETTINGS, otherShareBps: 10001 }), /split/);
  const form = d.parseSettingsForm({ setupDone: true, otherParentLabel: 'Sam', children: ['Ana'], graceMinutes: 5, shareText: '', currency: 'EUR', sep: '.' });
  assert.equal(form.otherShareBps, null);
  assert.deepEqual(d.addChild(['Ana'], ' Ben '), ['Ana', 'Ben']);
});

test('csv guards free text but exports a positive UTC offset unchanged', () => {
  const rows = d.toCSV([build(incidentInput({ offsetMin: 420, text: '=cmd' }))], settings).trim().split('\r\n');
  const header = rows[0].split(',');
  const cells = rows[1].split(',');
  assert.equal(cells[header.indexOf('UTC offset')], '+07:00');
  assert.ok(rows[1].includes("'=cmd"));
});

test('changing the time with a new UTC offset records the old offset in the revision', () => {
  const original = build(incidentInput({ offsetMin: 420 }));
  const r = d.applyEdit(original, incidentInput({ offsetMin: -300, occurredAt: at('2026-12-04T18:00:00.000Z') }), new Date('2026-12-06T09:00:00Z'));
  assert.equal(r.entry.utcOffsetMin, -300);
  const changes = r.entry.revisions[0].changes;
  const off = changes.find((c) => c.field === 'utcOffset');
  assert.deepEqual([off.before, off.after], ['+07:00', '-05:00']);
  assert.equal(d.offsetAfterRevision(r.entry, 0), 420);
  assert.equal(d.offsetAfterRevision(r.entry, 1), -300);
  assert.equal(d.readEntry(JSON.parse(JSON.stringify(r.entry))).utcOffsetMin, -300);
});

test('an edit that keeps the time keeps the stored offset and records no offset change', () => {
  const original = build(incidentInput({ offsetMin: 420 }));
  const r = d.applyEdit(original, incidentInput({ offsetMin: -300, text: 'Changed text.' }), new Date('2026-12-06T09:00:00Z'));
  assert.equal(r.entry.utcOffsetMin, 420);
  assert.ok(!r.entry.revisions[0].changes.some((c) => c.field === 'utcOffset'));
});

test('a backup with a non-status reimbursement change is rejected with a plain message', () => {
  const e = d.transitionReimbursement(build(expenseInput()), 'REQUESTED', new Date('2026-12-06T09:00:00Z'));
  const bad = JSON.parse(JSON.stringify(e));
  bad.revisions[0].changes[0].before = 'XX';
  assert.throws(() => d.readEntry(bad), (err) => err instanceof RangeError && /reimbursement/.test(err.message));
});
