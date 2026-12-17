import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  acceptQuote,
  assertNumberIntegrity,
  assertValidUpdate,
  canTransition,
  declineQuote,
  deleteDraft,
  deletedLabel,
  duplicateQuote,
  editDraft,
  formatQuoteNumber,
  isEditable,
  makeQuote,
  nextQuoteNumber,
  quoteLabel,
  sendQuote,
  STATUSES,
  TRANSITIONS,
  voidQuote,
} from '../src/domain/index.ts';
import { accepted, acceptance, declined, draft, room, sent, TODAY } from './helpers.mjs';

const inStatus = {
  draft: () => draft(),
  sent: () => sent(),
  accepted: () => accepted(),
  declined: () => declined(),
  void: () => voidQuote(sent(), TODAY, 'Customer moved'),
};
const attempt = {
  sent: (q) => sendQuote(q, TODAY),
  accepted: (q) => acceptQuote(q, acceptance),
  declined: (q) => declineQuote(q, TODAY, 'No'),
  void: (q) => voidQuote(q, TODAY, 'Entered in error'),
  draft: () => {
    throw new RangeError('no way back');
  },
};

test('every from/to pair succeeds only when the machine allows it', () => {
  for (const from of STATUSES) {
    for (const to of STATUSES) {
      const allowed = TRANSITIONS[from].includes(to);
      assert.equal(canTransition(from, to), allowed, `${from} -> ${to}`);
      if (allowed) assert.equal(attempt[to](inStatus[from]()).status, to, `${from} -> ${to}`);
      else assert.throws(() => attempt[to](inStatus[from]()), RangeError, `${from} -> ${to}`);
    }
  }
});

test('accepted and void are terminal; only non-accepted quotes can be voided', () => {
  assert.deepEqual(TRANSITIONS.accepted, []);
  assert.deepEqual(TRANSITIONS.void, []);
  assert.throws(() => voidQuote(accepted(), TODAY, 'x'), /read-only/);
  assert.equal(voidQuote(declined(), TODAY, 'Stale').voided.from, 'declined');
  assert.equal(voidQuote(draft(), TODAY, 'Stale').voided.from, 'draft');
});

test('void needs a reason; acceptance needs a name and a known method', () => {
  assert.throws(() => voidQuote(sent(), TODAY, '  '), /Reason is required/);
  assert.throws(() => acceptQuote(sent(), { ...acceptance, name: '' }), /Name is required/);
  assert.throws(
    () => acceptQuote(sent(), { ...acceptance, method: 'carrier pigeon' }),
    /how the quote/,
  );
  assert.throws(
    () => acceptQuote(sent(), { ...acceptance, acceptedOn: '2026-02-30' }),
    /does not exist/,
  );
});

test('sending needs a room and a discount within the subtotal', () => {
  assert.throws(() => sendQuote(draft({ rooms: [] }), TODAY), /at least one room/);
  assert.throws(() => sendQuote(draft({ discountMinor: 9_000_000 }), TODAY), /discount/);
  assert.equal(sendQuote(draft(), TODAY).sentOn, TODAY);
});

test('only drafts can be edited; an accepted quote is a read-only record', () => {
  assert.equal(isEditable(draft()), true);
  for (const s of ['sent', 'accepted', 'declined', 'void'])
    assert.equal(isEditable(inStatus[s]()), false);
  assert.throws(() => editDraft(sent(), { customerName: 'X' }), /Only a draft/);
  const edited = editDraft(draft(), { customerName: 'New Name', rooms: [] });
  assert.equal(edited.customerName, 'New Name');
  assert.equal(edited.number, 1);
});

test('quote numbers are formatted from the stored prefix and never change', () => {
  assert.equal(formatQuoteNumber('PB', 7), 'PB-0007');
  assert.equal(quoteLabel(draft()), 'PB-0001');
  assert.equal(formatQuoteNumber('ACME', 12_345), 'ACME-12345');
  assert.equal(deletedLabel('PB', 4), 'PB-0004 deleted draft');
});

test('the counter skips used and deleted numbers, so a deleted draft number is never reissued', () => {
  const a = draft({}, 1);
  const b = draft({ id: 'q-b' }, 2);
  const t = deleteDraft(b, TODAY);
  assert.deepEqual(t, { number: 2, deletedOn: TODAY });
  assert.equal(nextQuoteNumber(1, [a], []), 2);
  assert.equal(nextQuoteNumber(1, [a], [t]), 3);
  assert.equal(nextQuoteNumber(9, [a], [t]), 9);
  assert.throws(() => deleteDraft(sent(), TODAY), /Only a draft/);
  assert.throws(() => deleteDraft(accepted(), TODAY), /Only a draft/);
});

test('number integrity: duplicates and counters that would reuse a number are rejected', () => {
  const a = draft({}, 1);
  assertNumberIntegrity(2, [a], []);
  assert.throws(() => assertNumberIntegrity(1, [a], []), /reuse/);
  assert.throws(() => assertNumberIntegrity(5, [a, draft({ id: 'q-b' }, 1)], []), /share a number/);
  assert.throws(
    () => assertNumberIntegrity(5, [a], [{ number: 1, deletedOn: TODAY }]),
    /share a number/,
  );
});

test('duplicating an accepted quote gives a fresh draft with new ids and the next number', () => {
  let n = 0;
  const copy = duplicateQuote(accepted(), 'q-copy', 2, 'PB', '2026-12-07', (p) => `${p}-${++n}`);
  assert.equal(copy.status, 'draft');
  assert.equal(copy.number, 2);
  assert.equal(copy.createdOn, '2026-12-07');
  assert.equal(copy.acceptance, null);
  assert.equal(copy.sentOn, null);
  assert.notEqual(copy.rooms[0].id, 'r1');
  assert.notEqual(copy.rooms[0].openings[0].id, 'o1');
  assert.equal(copy.rooms[0].lengthH, 1200);
});

test('storage guard: content never changes with a status change, and numbers never change', () => {
  const d = draft();
  assertValidUpdate(d, editDraft(d, { customerName: 'Changed' }));
  assertValidUpdate(d, sendQuote(d, TODAY));
  assert.throws(
    () => assertValidUpdate(d, { ...sendQuote(d, TODAY), customerName: 'Sneaky' }),
    /Content cannot change/,
  );
  assert.throws(() => assertValidUpdate(d, { ...d, number: 9 }), /never change/);
  assert.throws(() => assertValidUpdate(d, { ...d, prefix: 'ZZ' }), /never change/);
  assert.throws(
    () => assertValidUpdate(sent(), { ...sent(), customerName: 'Edit' }),
    /Only a draft/,
  );
  assert.throws(() => assertValidUpdate(accepted(), voidQuote(sent(), TODAY, 'x')), /read-only/);
  assert.throws(
    () => assertValidUpdate(d, editDraft(d, { currency: 'EUR' })),
    /cannot change once/,
  );
  assertValidUpdate(
    draft({ rooms: [] }),
    editDraft(draft({ rooms: [] }), { currency: 'EUR', unit: 'm' }),
  );
  assert.throws(
    () => assertValidUpdate(sent(), { ...acceptQuote(sent(), acceptance), sentOn: '2026-01-01' }),
    /Earlier records/,
  );
});

test('records must agree with the status', () => {
  assert.throws(() => makeQuote({ ...draft(), status: 'accepted' }), /do not match/);
  assert.throws(() => makeQuote({ ...sent(), acceptance }), /do not match/);
  assert.throws(() => makeQuote({ ...draft(), sentOn: TODAY }), /do not match/);
  assert.throws(() => makeQuote({ ...draft(), status: 'void' }), /do not match/);
});

test('quote field validation: currency, prefix, rooms, text limits', () => {
  assert.throws(() => makeQuote({ ...draft(), currency: 'usd' }), /three-letter/);
  assert.throws(() => makeQuote({ ...draft(), prefix: 'bad prefix!' }), /prefix/);
  assert.throws(() => makeQuote({ ...draft(), customerName: ' ' }), /Customer name is required/);
  assert.throws(() => makeQuote({ ...draft(), customerName: 'x'.repeat(81) }), /80 characters/);
  assert.throws(() => makeQuote({ ...draft(), taxBps: 10_001 }), /Tax rate/);
  assert.throws(() => makeQuote({ ...draft(), rooms: [room(), room()] }), /Duplicate room/);
  assert.throws(
    () =>
      makeQuote({
        ...draft(),
        rooms: Array.from({ length: 41 }, (_, i) => room({ id: `r${i}`, openings: [] })),
      }),
    /at most 40/,
  );
});

test('quote search matches number, customer, contact, address and room names; status filters combine', async () => {
  const { filterQuotes } = await import('../src/domain/index.ts');
  const list = [
    draft(
      {
        customerName: 'R. Alvarez',
        address: '12 Maple St',
        rooms: [room({ name: 'Living room' })],
      },
      1,
    ),
    sent({
      customerName: 'B. Chen',
      phone: '555 0199',
      address: '8 Oak Ave',
      rooms: [room({ id: 'r2', name: 'Kitchen' })],
    }),
    accepted({
      customerName: 'C. Diaz',
      address: '4 Elm Rd',
      rooms: [room({ id: 'r3', name: 'Bath' })],
    }),
  ];
  assert.equal(filterQuotes(list, '').length, 3);
  assert.deepEqual(
    filterQuotes(list, '  alvarez ').map((q) => q.customerName),
    ['R. Alvarez'],
  );
  assert.equal(filterQuotes(list, 'pb-0001').length, 3);
  assert.deepEqual(
    filterQuotes(list, '555 0199').map((q) => q.customerName),
    ['B. Chen'],
  );
  assert.deepEqual(
    filterQuotes(list, 'elm rd').map((q) => q.customerName),
    ['C. Diaz'],
  );
  assert.deepEqual(
    filterQuotes(list, 'KITCHEN').map((q) => q.customerName),
    ['B. Chen'],
  );
  assert.deepEqual(
    filterQuotes(list, '', 'draft').map((q) => q.customerName),
    ['R. Alvarez'],
  );
  assert.deepEqual(
    filterQuotes(list, 'r.', 'accepted').map((q) => q.customerName),
    [],
  );
  assert.deepEqual(
    filterQuotes(list, 'b.', 'sent').map((q) => q.customerName),
    ['B. Chen'],
  );
  assert.equal(filterQuotes(list, 'zzz').length, 0);
});
