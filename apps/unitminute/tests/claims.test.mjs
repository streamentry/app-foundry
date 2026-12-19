import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { claim, TODAY } from './fixtures.mjs';

const submitted = () => d.makeClaim(claim);

test('every documented claim transition works and every other one is refused', () => {
  const allowed = {
    submitted: ['paid', 'denied'],
    denied: ['appealed', 'writtenOff'],
    appealed: ['paid', 'upheld'],
    upheld: ['writtenOff'],
    paid: [],
    writtenOff: [],
  };
  for (const from of d.CLAIM_STATUSES) {
    assert.deepEqual([...d.claimTransitions(from)], allowed[from]);
    for (const to of d.CLAIM_STATUSES) {
      if (allowed[from].includes(to)) assert.doesNotThrow(() => d.assertClaimTransition(from, to));
      else assert.throws(() => d.assertClaimTransition(from, to), RangeError, `${from} to ${to}`);
    }
  }
});

test('the happy and unhappy paths through the machine', () => {
  const paid = d.markPaid(submitted());
  assert.equal(paid.status, 'paid');
  const denied = d.denyClaim(submitted(), { reason: 'Missing modifier', appealBy: '2026-12-20' });
  assert.equal(denied.denialReason, 'Missing modifier');
  const appealed = d.appealClaim(denied, { appealBy: null });
  assert.equal(appealed.appealBy, '2026-12-20');
  assert.equal(d.appealClaim(denied, { appealBy: '2026-12-31' }).appealBy, '2026-12-31');
  assert.equal(d.markPaid(appealed).status, 'paid');
  const upheld = d.upholdClaim(appealed);
  assert.equal(d.writeOffClaim(upheld, 'Not worth pursuing').status, 'writtenOff');
  assert.equal(
    d.writeOffClaim(denied, 'Timely filing passed').writeOffReason,
    'Timely filing passed',
  );
});

test('moves that skip a step are refused', () => {
  const denied = d.denyClaim(submitted(), { reason: '', appealBy: null });
  assert.throws(() => d.markPaid(denied), RangeError);
  assert.throws(() => d.upholdClaim(denied), RangeError);
  assert.throws(() => d.appealClaim(submitted(), { appealBy: null }), RangeError);
  assert.throws(() => d.writeOffClaim(submitted(), 'x'), RangeError);
  assert.throws(
    () => d.denyClaim(d.markPaid(submitted()), { reason: '', appealBy: null }),
    RangeError,
  );
});

test('a write-off needs a reason and only a written-off claim has one', () => {
  const denied = d.denyClaim(submitted(), { reason: '', appealBy: null });
  assert.throws(() => d.writeOffClaim(denied, '   '), /required/);
  assert.throws(() => d.makeClaim({ ...claim, status: 'writtenOff' }), /required/);
  assert.throws(() => d.makeClaim({ ...claim, writeOffReason: 'x' }), /written-off/);
});

test('outstanding is the sum of denied and appealed amounts only', () => {
  const mk = (id, status, amountMinor) => ({ ...claim, id, status, amountMinor });
  const claims = [
    mk('a', 'submitted', 100),
    mk('b', 'denied', 2500),
    mk('c', 'appealed', 1050),
    mk('d', 'upheld', 700),
    mk('e', 'paid', 900),
    mk('f', 'denied', 5),
  ];
  assert.equal(d.outstandingMinor(claims), 3555);
  assert.equal(d.outstandingMinor([]), 0);
});

test('days left counts local calendar days to the date the user set', () => {
  assert.equal(d.daysLeft('2026-12-20', TODAY), 15);
  assert.equal(d.daysLeft(TODAY, TODAY), 0);
  assert.equal(d.daysLeft('2026-12-01', TODAY), -4);
  assert.equal(d.daysLeft('2027-01-02', '2026-12-31'), 2);
  assert.equal(d.daysLeft('2028-03-01', '2028-02-28'), 2);
  assert.equal(d.daysLeft('2026-03-30', '2026-03-28'), 2);
  assert.equal(d.daysLeft(null, TODAY), null);
  assert.throws(() => d.daysLeft('2026-13-01', TODAY), RangeError);
});

test('claim validation rejects bad amounts, dates and text', () => {
  assert.throws(() => d.makeClaim({ ...claim, amountMinor: 0 }), RangeError);
  assert.throws(() => d.makeClaim({ ...claim, amountMinor: 12.5 }), RangeError);
  assert.throws(
    () => d.makeClaim({ ...claim, submittedOn: '2026-11-01' }),
    /before the date of service/,
  );
  assert.throws(() => d.makeClaim({ ...claim, dateOfService: '2026-02-30' }), RangeError);
  assert.throws(() => d.makeClaim({ ...claim, payer: '' }), /required/);
  assert.throws(() => d.makeClaim({ ...claim, clientCode: '' }), /required/);
  assert.throws(() => d.makeClaim({ ...claim, status: 'approved' }), RangeError);
  assert.throws(() => d.makeClaim({ ...claim, appealBy: 'soon' }), RangeError);
  assert.throws(() => d.makeClaim({ ...claim, denialReason: 'x'.repeat(201) }), /too long/);
});

test('open claims sort first by the nearest appeal-by date', () => {
  const mk = (id, status, appealBy, submittedOn) => ({
    ...claim,
    id,
    status,
    appealBy,
    submittedOn,
  });
  const sorted = d.sortClaims([
    mk('paid', 'paid', null, '2026-12-01'),
    mk('late', 'denied', '2026-12-30', '2026-11-25'),
    mk('sub', 'submitted', null, '2026-11-30'),
    mk('soon', 'appealed', '2026-12-10', '2026-11-26'),
    mk('none', 'denied', null, '2026-11-27'),
    mk('up', 'upheld', null, '2026-11-29'),
  ]);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['soon', 'late', 'none', 'sub', 'up', 'paid'],
  );
});

test('the claim form turns text into a submitted claim with integer cents', () => {
  const input = {
    dateOfService: '2026-11-20',
    clientCode: ' JD-04 ',
    payer: 'Acme',
    amount: '1,250.50',
    submittedOn: '2026-11-25',
  };
  const c = d.parseClaimForm(input, 'cx', '.');
  assert.equal(c.amountMinor, 125050);
  assert.equal(c.status, 'submitted');
  assert.equal(c.clientCode, 'JD-04');
  assert.equal(d.parseClaimForm({ ...input, amount: '125,50' }, 'cx', ',').amountMinor, 12550);
  assert.equal(d.parseClaimForm({ ...input, amount: '1.250,5' }, 'cx', ',').amountMinor, 125050);
  assert.throws(() => d.parseClaimForm({ ...input, amount: '' }, 'cx', '.'), /amount/);
  assert.throws(() => d.parseClaimForm({ ...input, amount: '-5' }, 'cx', '.'), RangeError);
  assert.throws(() => d.parseClaimForm({ ...input, amount: '1.234' }, 'cx', '.'), RangeError);
  assert.throws(
    () => d.parseClaimForm({ ...input, dateOfService: null }, 'cx', '.'),
    /date of service/,
  );
  assert.throws(
    () => d.parseClaimForm({ ...input, submittedOn: null }, 'cx', '.'),
    /submitted date/,
  );
});

test('money formats as plain cents text', () => {
  assert.equal(d.plainMinor(12550), '125.50');
  assert.equal(d.plainMinor(5), '0.05');
  assert.equal(d.formatMinorForEdit(12550, ','), '125,50');
  assert.match(d.formatCurrency(12550, 'USD', 'en-US'), /125\.50/);
  assert.equal(d.formatCurrency(1, 'NOPE!', 'en-US'), 'NOPE! 0.01');
});

test('claims search and status filters find claims by client, payer, dates, note, amount or status', () => {
  const mk = (id, extra = {}) => d.makeClaim({ ...claim, id, ...extra });
  const submitted = mk('a', {
    clientCode: 'JD-04',
    payer: 'Acme Health',
    amountMinor: 125050,
    dateOfService: '2026-11-20',
    submittedOn: '2026-11-25',
  });
  const denied = d.denyClaim(
    mk('b', {
      clientCode: 'RK-12',
      payer: 'Blue Shield',
      amountMinor: 8400,
      dateOfService: '2026-11-18',
      submittedOn: '2026-11-19',
    }),
    { reason: 'Missing modifier', appealBy: '2026-12-20' },
  );
  const paid = d.markPaid(
    mk('c', {
      clientCode: 'JD-04',
      payer: 'Medicare',
      amountMinor: 5000,
      dateOfService: '2026-11-10',
      submittedOn: '2026-11-11',
    }),
  );
  const writtenOff = d.writeOffClaim(
    d.denyClaim(
      mk('d', {
        clientCode: 'AB-01',
        payer: 'Aetna',
        amountMinor: 3000,
        dateOfService: '2026-10-30',
        submittedOn: '2026-10-31',
      }),
      { reason: 'Timely filing', appealBy: null },
    ),
    'Not worth pursuing',
  );
  const list = [submitted, denied, paid, writtenOff];
  const ids = (items) => items.map((c) => c.id);
  assert.deepEqual(ids(d.filterClaims(list, '')), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids(d.filterClaims(list, '  jd-04 ')), ['a', 'c']);
  assert.deepEqual(ids(d.filterClaims(list, 'BLUE shield')), ['b']);
  assert.deepEqual(ids(d.filterClaims(list, 'missing modifier')), ['b']);
  assert.deepEqual(ids(d.filterClaims(list, 'timely filing')), ['d']);
  assert.deepEqual(ids(d.filterClaims(list, '1250.50')), ['a']);
  assert.deepEqual(ids(d.filterClaims(list, '2026-12-20')), ['b']);
  assert.deepEqual(ids(d.filterClaims(list, 'denied')), ['b']);
  assert.deepEqual(ids(d.filterClaims(list, '', 'denied')), ['b']);
  assert.deepEqual(ids(d.filterClaims(list, '', 'paid')), ['c']);
  assert.deepEqual(ids(d.filterClaims(list, '', 'submitted')), ['a']);
  assert.deepEqual(ids(d.filterClaims(list, '', 'writtenOff')), ['d']);
  assert.deepEqual(ids(d.filterClaims(list, 'jd-04', 'paid')), ['c']);
  assert.deepEqual(ids(d.filterClaims(list, 'jd-04', 'denied')), []);
  assert.deepEqual(ids(d.filterClaims(list, 'zzz')), []);
});

test('appeal deadlines count open claims that passed or fall within the window', () => {
  const mk = (id, status, appealBy, extra = {}) =>
    d.makeClaim({ ...claim, id, status, appealBy, ...extra });
  const claims = [
    mk('past', 'denied', '2026-12-04'),
    mk('today', 'appealed', TODAY),
    mk('week', 'denied', '2026-12-12'),
    mk('later', 'denied', '2026-12-13'),
    mk('none', 'denied', null),
    mk('paid', 'paid', '2026-12-01'),
    mk('off', 'writtenOff', '2026-12-01', { writeOffReason: 'Not worth pursuing' }),
  ];
  assert.deepEqual(d.appealDeadlines(claims, TODAY), { past: 1, dueSoon: 2 });
  assert.deepEqual(d.appealDeadlines(claims, TODAY, 0), { past: 1, dueSoon: 1 });
  assert.deepEqual(d.appealDeadlines(claims, TODAY, 8), { past: 1, dueSoon: 3 });
  assert.deepEqual(d.appealDeadlines([], TODAY), { past: 0, dueSoon: 0 });
  assert.throws(() => d.appealDeadlines(claims, TODAY, -1), RangeError);
  assert.throws(() => d.appealDeadlines(claims, TODAY, 1.5), RangeError);
});
