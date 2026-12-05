import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  approveChangeOrder, assertValidUpdate, canTransition, createChangeOrder, deleteDraft, editDraft, formatCoNumber,
  isEditable, makeChangeOrder, rejectChangeOrder, sendChangeOrder, STATUSES, TRANSITIONS, voidChangeOrder,
} from '../src/domain/index.ts';
import { approval, approved, draft, project, rejected, sampleInput, sent, TODAY } from './helpers.mjs';

const REASON = 'Entered in error';

const inStatus = {
  draft: () => draft(),
  sent: () => sent(),
  approved: () => approved(),
  rejected: () => rejected(),
  void: () => voidChangeOrder(sent(), TODAY, REASON),
};

const attempt = {
  sent: (co) => sendChangeOrder(co, TODAY),
  approved: (co) => approveChangeOrder(co, approval),
  rejected: (co) => rejectChangeOrder(co, TODAY, 'No'),
  void: (co) => voidChangeOrder(co, TODAY, REASON),
  draft: () => { throw new RangeError('There is no way back to draft'); },
};

test('full status machine: every from/to pair succeeds only when allowed', () => {
  for (const from of STATUSES) {
    for (const to of STATUSES) {
      const allowed = TRANSITIONS[from].includes(to);
      assert.equal(canTransition(from, to), allowed, `${from} -> ${to}`);
      if (allowed) {
        assert.equal(attempt[to](inStatus[from]()).status, to, `${from} -> ${to} should work`);
      } else {
        assert.throws(() => attempt[to](inStatus[from]()), RangeError, `${from} -> ${to} should be rejected`);
      }
    }
  }
});

test('allowed paths match the brief exactly', () => {
  assert.deepEqual(TRANSITIONS.draft, ['sent', 'void']);
  assert.deepEqual(TRANSITIONS.sent, ['approved', 'rejected', 'void']);
  assert.deepEqual(TRANSITIONS.approved, ['void']);
  assert.deepEqual(TRANSITIONS.rejected, ['void']);
  assert.deepEqual(TRANSITIONS.void, []);
});

test('rejected transitions explain themselves and change nothing', () => {
  const d = draft();
  assert.throws(() => approveChangeOrder(d, approval), /draft change order cannot become approved/);
  assert.throws(() => rejectChangeOrder(d, TODAY, ''), /cannot become rejected/);
  assert.throws(() => sendChangeOrder(approved(), TODAY), /approved change order cannot become sent/);
  assert.throws(() => voidChangeOrder(voidChangeOrder(d, TODAY, REASON), TODAY, REASON), /void change order cannot change status/);
  assert.throws(() => approveChangeOrder(rejected(), approval), RangeError);
  assert.equal(d.status, 'draft');
  assert.equal(d.approval, null);
});

test('void always needs a reason and keeps the earlier records', () => {
  assert.throws(() => voidChangeOrder(sent(), TODAY, ''), /Reason for voiding is required/);
  assert.throws(() => voidChangeOrder(sent(), TODAY, '   '), /required/);
  assert.throws(() => voidChangeOrder(sent(), 'yesterday', REASON), RangeError);
  const v = voidChangeOrder(approved(), '2026-12-06', REASON);
  assert.equal(v.status, 'void');
  assert.equal(v.voided.from, 'approved');
  assert.equal(v.voided.reason, REASON);
  assert.equal(v.approval.approverName, 'R. Alvarez'); // history kept
  assert.equal(voidChangeOrder(draft(), TODAY, REASON).voided.from, 'draft');
  assert.equal(voidChangeOrder(draft(), TODAY, REASON).sentOn, null);
});

test('approval record needs a name, a real date and a method; it is a record, not a signature', () => {
  const s = sent();
  assert.throws(() => approveChangeOrder(s, { ...approval, approverName: ' ' }), /Approver name is required/);
  assert.throws(() => approveChangeOrder(s, { ...approval, approvedOn: '2026-02-30' }), RangeError);
  assert.throws(() => approveChangeOrder(s, { ...approval, method: 'carrierPigeon' }), /how the approval was given/);
  assert.throws(() => approveChangeOrder(s, { ...approval, note: 'x'.repeat(501) }), /500 characters/);
  for (const method of ['inPerson', 'email', 'text', 'phone', 'other']) {
    assert.equal(approveChangeOrder(s, { ...approval, method }).approval.method, method);
  }
  const a = approveChangeOrder(s, approval);
  assert.equal(a.status, 'approved');
  assert.deepEqual(a.approval, approval);
});

test('sending needs at least one line item and records the sent date', () => {
  const empty = createChangeOrder(project(), sampleInput({ lines: [] }), TODAY).co;
  assert.throws(() => sendChangeOrder(empty, TODAY), /at least one line/);
  assert.equal(sent().sentOn, TODAY);
});

test('only drafts are editable; everything else is read-only', () => {
  assert.equal(isEditable(draft()), true);
  for (const s of ['sent', 'approved', 'rejected', 'void']) {
    assert.equal(isEditable(inStatus[s]()), false, s);
    assert.throws(() => editDraft(inStatus[s](), sampleInput()), /Only a draft can be edited/);
  }
  const input = sampleInput({ title: 'Add two outlets' });
  delete input.id;
  const edited = editDraft(draft(), input);
  assert.equal(edited.title, 'Add two outlets');
  assert.equal(edited.number, 1);
});

test('assertValidUpdate blocks content edits outside drafts and number changes', () => {
  const d = draft();
  assert.doesNotThrow(() => assertValidUpdate(d, { ...d, title: 'New title' }));
  const s = sendChangeOrder(d, TODAY);
  assert.doesNotThrow(() => assertValidUpdate(d, s));
  assert.throws(() => assertValidUpdate(s, { ...s, title: 'Sneaky' }), /Only a draft/);
  assert.throws(() => assertValidUpdate(d, { ...s, title: 'Changed while sending' }), /Content cannot change/);
  assert.throws(() => assertValidUpdate(d, { ...d, number: 9 }), /never change/);
  assert.throws(() => assertValidUpdate(d, { ...d, projectId: 'other' }), /never change/);
  const a = approveChangeOrder(s, approval);
  assert.throws(() => assertValidUpdate(a, { ...s, status: 'sent' }), RangeError);
  assert.throws(() => assertValidUpdate(a, makeChangeOrder({ ...a, status: 'void', voided: { voidedOn: TODAY, reason: 'x', from: 'approved' }, approval: { ...approval, approverName: 'Someone else' } })), /Earlier records/);
});

test('status and records must agree', () => {
  const d = draft();
  assert.throws(() => makeChangeOrder({ ...d, status: 'approved' }), RangeError);
  assert.throws(() => makeChangeOrder({ ...d, status: 'sent', sentOn: null }), /Sent date/);
  assert.throws(() => makeChangeOrder({ ...d, approval }), /Approval record/);
  assert.throws(() => makeChangeOrder({ ...d, status: 'bogus' }), /Unknown status/);
  assert.throws(() => makeChangeOrder({ ...d, reason: 'because' }), /Unknown reason/);
  assert.throws(() => makeChangeOrder({ ...d, title: ' ' }), /Title is required/);
  assert.throws(() => makeChangeOrder({ ...d, timeImpactDays: 1.5 }), RangeError);
  assert.throws(() => makeChangeOrder({ ...d, timeImpactDays: -1 }), RangeError);
  assert.throws(() => makeChangeOrder({ ...d, taxBps: 10_001 }), RangeError);
  assert.throws(() => makeChangeOrder({ ...d, lines: [d.lines[0], d.lines[0]] }), /Duplicate line ids/);
});

test('CO numbers are sequential per project and the counter only goes up', () => {
  let p = project();
  const numbers = [];
  for (let i = 0; i < 3; i += 1) {
    const r = createChangeOrder(p, sampleInput({ id: `c${i}` }), TODAY);
    p = r.project;
    numbers.push(r.co.number);
  }
  assert.deepEqual(numbers, [1, 2, 3]);
  assert.equal(p.nextNumber, 4);
  const other = createChangeOrder(project({ id: 'p2' }), sampleInput({ id: 'z' }), TODAY);
  assert.equal(other.co.number, 1); // each project has its own sequence
  assert.equal(formatCoNumber(7), 'CO-007');
  assert.equal(formatCoNumber(1234), 'CO-1234');
});

test('a deleted draft leaves a tombstone and its number is never reused', () => {
  let p = project();
  const made = [];
  for (let i = 1; i <= 4; i += 1) {
    const r = createChangeOrder(p, sampleInput({ id: `c${i}` }), TODAY);
    p = r.project;
    made.push(r.co);
  }
  const tomb = deleteDraft(made[3], TODAY); // delete the newest draft, CO-004
  assert.deepEqual(tomb, { projectId: 'p1', number: 4, deletedOn: TODAY });
  const next = createChangeOrder(p, sampleInput({ id: 'c5' }), TODAY);
  assert.equal(next.co.number, 5, 'CO-004 is skipped, not reused');
  assert.equal(next.project.nextNumber, 6);
});

test('only drafts can be deleted', () => {
  assert.throws(() => deleteDraft(sent(), TODAY), /Only a draft can be deleted/);
  assert.throws(() => deleteDraft(approved(), TODAY), RangeError);
  assert.throws(() => deleteDraft(rejected(), TODAY), RangeError);
  assert.throws(() => deleteDraft(voidChangeOrder(draft(), TODAY, REASON), TODAY), RangeError);
  assert.throws(() => deleteDraft(draft(), '2026-99-01'), RangeError);
});

test('a project that used every number refuses a new change order', () => {
  assert.throws(() => createChangeOrder(project({ nextNumber: 100_000 }), sampleInput(), TODAY), RangeError);
  assert.equal(createChangeOrder(project({ nextNumber: 99_999 }), sampleInput(), TODAY).co.number, 99_999);
});
