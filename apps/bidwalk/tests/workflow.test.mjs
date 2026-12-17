import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  acceptBid,
  addRoom,
  assertNumberIntegrity,
  assertValidUpdate,
  canDelete,
  canEditScope,
  canRecordSelection,
  createBid,
  declineBid,
  deleteDraft,
  deletedLabel,
  formatBidNumber,
  makeBid,
  moveRoom,
  nextStatuses,
  presentBid,
  removeLine,
  removeRoom,
  replaceRoom,
  setSelection,
  unaccountedNumbers,
  upsertLine,
  wouldDropSelection,
  voidBid,
  findRoom,
  findLine,
  defaultRates,
  DEFAULT_SETTINGS,
  filterBidEntries,
  summarizeBid,
} from '../src/domain/index.ts';
import { line, newBidInput, sampleBid, selection, TODAY } from './helpers.mjs';

const acceptance = { name: 'R. Alvarez', acceptedOn: TODAY, method: 'inPerson', note: 'On site' };
const presented = () => presentBid(sampleBid(), TODAY);
const accepted = () => acceptBid(presented(), acceptance);

test('createBid numbers from the counter and returns the next', () => {
  const { bid, nextNumber } = createBid(7, newBidInput(), TODAY);
  assert.equal(bid.number, 7);
  assert.equal(nextNumber, 8);
  assert.equal(bid.status, 'draft');
  assert.equal(formatBidNumber(bid.number), 'BW-007');
  assert.throws(() => createBid(0, newBidInput(), TODAY), RangeError);
  assert.throws(() => createBid(100_000, newBidInput(), TODAY), /No more bid numbers/);
});

test('new bids start with no invented rates', () => {
  assert.deepEqual(defaultRates(DEFAULT_SETTINGS), { markupBps: 0, contingencyBps: 0, taxBps: 0 });
  assert.deepEqual(defaultRates({ ...DEFAULT_SETTINGS, defaultMarkupBps: 1500 }), {
    markupBps: 1500,
    contingencyBps: 0,
    taxBps: 0,
  });
});

test('valid transitions: draft -> presented -> accepted | declined, and void', () => {
  assert.deepEqual(nextStatuses(sampleBid()), ['presented', 'void']);
  assert.deepEqual(nextStatuses(presented()), ['accepted', 'declined', 'void']);
  assert.deepEqual(nextStatuses(accepted()), []);
  const declined = declineBid(presented(), TODAY, 'Too costly');
  assert.equal(declined.status, 'declined');
  assert.deepEqual(nextStatuses(declined), ['void']);
  assert.equal(accepted().acceptance.method, 'inPerson');
});

test('invalid transitions are refused', () => {
  const draft = sampleBid();
  assert.throws(() => acceptBid(draft, acceptance), /cannot become accepted/);
  assert.throws(() => declineBid(draft, TODAY, ''), /cannot become declined/);
  assert.throws(() => presentBid(presented(), TODAY), /cannot become presented/);
  assert.throws(() => presentBid(accepted(), TODAY), /final/);
  assert.throws(() => voidBid(accepted(), TODAY, 'oops'), /final/);
  assert.throws(
    () => acceptBid(declineBid(presented(), TODAY, ''), acceptance),
    /cannot become accepted/,
  );
  const voided = voidBid(sampleBid(), TODAY, 'Duplicate');
  assert.throws(() => presentBid(voided, TODAY), /cannot become presented/);
  assert.throws(() => voidBid(voided, TODAY, 'again'), /cannot become void/);
});

test('presenting needs at least one priced line', () => {
  const { bid } = createBid(1, newBidInput(), TODAY);
  assert.throws(() => presentBid(bid, TODAY), /Price at least one line/);
  assert.throws(
    () => presentBid(addRoom(bid, { id: 'r', kind: 'other', name: 'Hall', lines: [] }), TODAY),
    /Price at least one line/,
  );
});

test('acceptance needs a name, a real date and a method; the note is optional', () => {
  assert.throws(() => acceptBid(presented(), { ...acceptance, name: '  ' }), /Name is required/);
  assert.throws(
    () => acceptBid(presented(), { ...acceptance, acceptedOn: '2026-13-01' }),
    RangeError,
  );
  assert.throws(
    () => acceptBid(presented(), { ...acceptance, method: 'carrier pigeon' }),
    /Choose how/,
  );
  assert.equal(acceptBid(presented(), { ...acceptance, note: '' }).acceptance.note, '');
});

test('void needs a reason and remembers what the bid was; declined can be voided', () => {
  assert.throws(() => voidBid(sampleBid(), TODAY, '  '), /Reason for voiding is required/);
  const v = voidBid(presented(), TODAY, 'Client moved');
  assert.equal(v.voided.from, 'presented');
  assert.equal(
    voidBid(declineBid(presented(), TODAY, 'no'), TODAY, 'Closed').voided.from,
    'declined',
  );
  assert.equal(v.presentedOn, TODAY);
});

test('capabilities by status', () => {
  const draft = sampleBid();
  assert.deepEqual(
    [canEditScope(draft), canRecordSelection(draft), canDelete(draft)],
    [true, true, true],
  );
  assert.deepEqual(
    [canEditScope(presented()), canRecordSelection(presented()), canDelete(presented())],
    [true, true, false],
  );
  assert.deepEqual(
    [canEditScope(accepted()), canRecordSelection(accepted()), canDelete(accepted())],
    [false, true, false],
  );
  const declined = declineBid(presented(), TODAY, '');
  assert.deepEqual([canEditScope(declined), canRecordSelection(declined)], [false, false]);
  assert.deepEqual(
    [
      canEditScope(voidBid(sampleBid(), TODAY, 'x')),
      canRecordSelection(voidBid(sampleBid(), TODAY, 'x')),
    ],
    [false, false],
  );
});

test('records must agree with the status', () => {
  assert.throws(
    () => makeBid({ ...sampleBid(), status: 'accepted', presentedOn: TODAY }),
    /Acceptance record does not match/,
  );
  assert.throws(
    () => makeBid({ ...sampleBid(), presentedOn: TODAY }),
    /Presented date does not match/,
  );
  assert.throws(() => makeBid({ ...sampleBid(), acceptance }), /Acceptance record does not match/);
  assert.throws(() => makeBid({ ...sampleBid(), status: 'nope' }), /Unknown status/);
});

test('a draft can be edited, an accepted bid is read-only for scope but takes selections', () => {
  const draft = sampleBid();
  assertValidUpdate(draft, upsertLine(draft, 'r2', line('l9', 'Paint', 100, 10_000)));
  assertValidUpdate(draft, { ...draft, markupBps: 1200 });
  const frozen = accepted();
  assert.throws(
    () => assertValidUpdate(frozen, upsertLine(frozen, 'r2', line('l9', 'Paint', 100, 10_000))),
    /read-only/,
  );
  assert.throws(() => assertValidUpdate(frozen, { ...frozen, markupBps: 1 }), /read-only/);
  assert.throws(() => assertValidUpdate(frozen, removeRoom(frozen, 'r2')), /read-only/);
  assertValidUpdate(frozen, setSelection(frozen, 'r1', 'l2', selection(424_000)));
});

test('declined and void bids accept no changes at all', () => {
  const declined = declineBid(presented(), TODAY, '');
  assert.throws(
    () => assertValidUpdate(declined, setSelection(declined, 'r1', 'l2', selection(1))),
    /cannot take selections|read-only/,
  );
  assert.throws(() => assertValidUpdate(declined, { ...declined, title: 'Other' }), /read-only/);
  const v = voidBid(sampleBid(), TODAY, 'x');
  assert.throws(() => assertValidUpdate(v, { ...v, title: 'Other' }), /read-only/);
});

test('a status change cannot smuggle in other edits, and records cannot change alone', () => {
  const p = presented();
  assert.throws(
    () => assertValidUpdate(p, { ...acceptBid(p, acceptance), markupBps: 5 }),
    /cannot also change/,
  );
  assert.throws(
    () => assertValidUpdate(p, { ...p, presentedOn: '2026-01-01' }),
    /only change with the status/,
  );
  const a = accepted();
  assert.throws(
    () => assertValidUpdate(a, { ...a, acceptance: { ...acceptance, name: 'Someone else' } }),
    /only change with the status/,
  );
  assert.throws(
    () => assertValidUpdate(a, { ...a, status: 'draft', acceptance: null, presentedOn: null }),
    /final/,
  );
  assert.throws(
    () => assertValidUpdate(sampleBid(), { ...sampleBid(), number: 9 }),
    /keeps its id, number/,
  );
});

test('currency is fixed once the bid has a line', () => {
  const draft = sampleBid();
  assert.throws(
    () => assertValidUpdate(draft, { ...draft, currency: 'EUR' }),
    /currency cannot change/,
  );
  const { bid } = createBid(1, newBidInput(), TODAY);
  assertValidUpdate(bid, { ...bid, currency: 'EUR' });
});

test('selections need an allowance line and are cleared when the allowance is switched off', () => {
  const bid = sampleBid();
  assert.throws(() => setSelection(bid, 'r1', 'l1', selection(1)), /Only an allowance line/);
  assert.throws(() => setSelection(bid, 'nope', 'l2', selection(1)), /no longer exists/);
});

test('switching an allowance off drops its selection', () => {
  const withSel = setSelection(sampleBid(), 'r1', 'l2', selection(424_000));
  const l2 = findLine(findRoom(withSel, 'r1'), 'l2');
  assert.equal(l2.selection.actualMinor, 424_000);
  const off = upsertLine(withSel, 'r1', { ...l2, allowanceMinor: null }, { dropSelection: true });
  assert.equal(findLine(findRoom(off, 'r1'), 'l2').selection, null);
  assert.equal(setSelection(withSel, 'r1', 'l2', null).rooms[0].lines[1].selection, null);
});

test('room order: move up and down, stops at the ends, ids are unchanged', () => {
  let bid = addRoom(sampleBid(), { id: 'r3', kind: 'living', name: 'Living', lines: [] });
  assert.deepEqual(
    bid.rooms.map((r) => r.id),
    ['r1', 'r2', 'r3'],
  );
  bid = moveRoom(bid, 'r3', -1);
  assert.deepEqual(
    bid.rooms.map((r) => r.id),
    ['r1', 'r3', 'r2'],
  );
  bid = moveRoom(bid, 'r1', -1);
  assert.deepEqual(
    bid.rooms.map((r) => r.id),
    ['r1', 'r3', 'r2'],
  );
  bid = moveRoom(bid, 'r2', 1);
  assert.deepEqual(
    bid.rooms.map((r) => r.id),
    ['r1', 'r3', 'r2'],
  );
  bid = moveRoom(bid, 'r1', 1);
  assert.deepEqual(
    bid.rooms.map((r) => r.id),
    ['r3', 'r1', 'r2'],
  );
  assert.throws(() => moveRoom(bid, 'zzz', 1), /no longer exists/);
});

test('rooms and lines are edited immutably', () => {
  const bid = sampleBid();
  const snapshot = JSON.stringify(bid);
  const renamed = replaceRoom(bid, { ...bid.rooms[0], name: 'Galley' });
  assert.equal(renamed.rooms[0].name, 'Galley');
  const fewer = removeLine(bid, 'r1', 'l1');
  assert.equal(fewer.rooms[0].lines.length, 2);
  assert.equal(removeRoom(bid, 'r1').rooms.length, 1);
  assert.equal(JSON.stringify(bid), snapshot);
  assert.throws(() => upsertLine(bid, 'nope', line('z', 'z', 100, 1)), /no longer exists/);
});

test('limits: rooms, lines, text, money', () => {
  const bid = sampleBid();
  assert.throws(() => makeBid({ ...bid, title: '  ' }), /Bid title is required/);
  assert.throws(() => makeBid({ ...bid, currency: 'usd' }), /three-letter/);
  assert.throws(() => makeBid({ ...bid, markupBps: 10_001 }), /Markup is out of range/);
  assert.throws(
    () =>
      makeBid({
        ...bid,
        rooms: Array.from({ length: 41 }, (_, i) => ({
          id: `r${i}`,
          kind: 'other',
          name: 'R',
          lines: [],
        })),
      }),
    /at most 40 rooms/,
  );
  assert.throws(
    () =>
      makeBid({
        ...bid,
        rooms: [
          {
            ...bid.rooms[0],
            lines: Array.from({ length: 61 }, (_, i) => line(`l${i}`, 'x', 100, 1)),
          },
        ],
      }),
    /at most 60 lines/,
  );
  assert.throws(
    () => makeBid({ ...bid, rooms: [bid.rooms[0], bid.rooms[0]] }),
    /Duplicate room ids/,
  );
  assert.throws(
    () =>
      makeBid({
        ...bid,
        rooms: [{ ...bid.rooms[0], lines: [line('d', 'x', 100, 1), line('d', 'y', 100, 1)] }],
      }),
    /Duplicate line ids/,
  );
  assert.throws(
    () =>
      makeBid({
        ...bid,
        rooms: [{ ...bid.rooms[0], lines: [line('d', 'x', 99_999_999, 10_000_000_000)] }],
      }),
    /too large/,
  );
  assert.throws(
    () => makeBid({ ...bid, rooms: [{ ...bid.rooms[0], lines: [line('d', 'x', 0, 1)] }] }),
    /Quantity is out of range/,
  );
  assert.throws(
    () => makeBid({ ...bid, rooms: [{ ...bid.rooms[0], lines: [line('d', 'x', 100, 1.5)] }] }),
    /Unit cost is out of range/,
  );
  assert.throws(
    () =>
      makeBid({
        ...bid,
        rooms: [{ ...bid.rooms[0], lines: [line('d', 'x', 100, 1, { selection: selection(5) })] }],
      }),
    /Only an allowance line/,
  );
});

test('deleting a draft records its number; only drafts can be deleted', () => {
  const t = deleteDraft(sampleBid(), TODAY);
  assert.deepEqual(t, { number: 1, deletedOn: TODAY });
  assert.equal(deletedLabel(t.number), 'BW-001 deleted draft');
  assert.throws(() => deleteDraft(presented(), TODAY), /Only a draft can be deleted/);
  assert.throws(() => deleteDraft(accepted(), TODAY), /Only a draft/);
});

test('numbers are never reused: a deleted draft number stays skipped', () => {
  const first = createBid(1, newBidInput({ id: 'a' }), TODAY);
  const second = createBid(first.nextNumber, newBidInput({ id: 'b' }), TODAY);
  const tomb = deleteDraft(first.bid, TODAY);
  const third = createBid(second.nextNumber, newBidInput({ id: 'c' }), TODAY);
  assert.equal(third.bid.number, 3);
  assertNumberIntegrity([second.bid, third.bid], [tomb], third.nextNumber);
  assert.deepEqual(unaccountedNumbers([second.bid, third.bid], [tomb], third.nextNumber), []);
  assert.deepEqual(unaccountedNumbers([third.bid], [], 4), [1, 2]);
});

test('number integrity rejects duplicates, counters that would reuse, and live numbers also on record as deleted', () => {
  const { bid } = createBid(1, newBidInput(), TODAY);
  assert.throws(() => assertNumberIntegrity([bid, { ...bid, id: 'other' }], [], 2), /used twice/);
  assert.throws(() => assertNumberIntegrity([bid], [], 1), /would reuse/);
  assert.throws(
    () => assertNumberIntegrity([bid], [{ number: 1, deletedOn: TODAY }], 2),
    /used twice/,
  );
  assert.throws(
    () => assertNumberIntegrity([], [{ number: 5, deletedOn: TODAY }], 3),
    /would reuse/,
  );
  assert.throws(() => assertNumberIntegrity([], [], 0), /out of range/);
  assertNumberIntegrity([], [], 1);
});

test('turning an allowance off is refused while a selection exists unless explicitly confirmed', () => {
  const withSel = setSelection(sampleBid(), 'r1', 'l2', selection(424_000));
  const l2 = findLine(findRoom(withSel, 'r1'), 'l2');
  const off = { ...l2, allowanceMinor: null, selection: null };
  assert.equal(wouldDropSelection(withSel, 'r1', off), true);
  assert.throws(() => upsertLine(withSel, 'r1', off), /recorded selection/);
  assert.equal(
    findLine(findRoom(upsertLine(withSel, 'r1', off, { dropSelection: true }), 'r1'), 'l2')
      .selection,
    null,
  );
  assert.equal(wouldDropSelection(sampleBid(), 'r1', { ...l2, allowanceMinor: null }), false);
  assert.equal(wouldDropSelection(withSel, 'r1', { ...l2, description: 'Edited' }), false);
});

test('acceptBid needs a priced line and a date on or after presentation', () => {
  const zero = presentBid(sampleBid(), TODAY);
  const empty = {
    ...zero,
    rooms: zero.rooms.map((r) => ({
      ...r,
      lines: r.lines.map((l) => ({ ...l, unitCostMinor: 0, allowanceMinor: null })),
    })),
  };
  assert.throws(() => acceptBid(empty, acceptance), /Price at least one line/);
  assert.throws(
    () => acceptBid(presented(), { ...acceptance, acceptedOn: '2026-12-04' }),
    /before the bid was presented/,
  );
  assert.equal(
    acceptBid(presented(), { ...acceptance, acceptedOn: '2026-12-06' }).acceptance.acceptedOn,
    '2026-12-06',
  );
});

test('home bid search and filters find bids by number, title, client, address or room; over allowance filters selections', () => {
  const draftBid = sampleBid();
  const presentedBid = presentBid(
    sampleBid({
      id: 'b2',
      number: 2,
      title: 'Oak Ridge project',
      client: 'M. Chen',
      address: '14 Pine St',
      rooms: [
        { id: 'r9', kind: 'living', name: 'Sunroom', lines: [line('l9x', 'Paint', 100, 10_000)] },
      ],
    }),
    TODAY,
  );
  const overBid = acceptBid(
    presentBid(
      setSelection(
        sampleBid({
          id: 'b3',
          number: 3,
          title: 'Harbor bath',
          client: 'S. Patel',
          address: '22 Bay Rd',
        }),
        'r1',
        'l2',
        selection(424_000),
      ),
      TODAY,
    ),
    acceptance,
  );
  const entries = [draftBid, presentedBid, overBid].map((bid) => ({
    bid,
    summary: summarizeBid(bid),
  }));
  const numbers = (list) => list.map((e) => e.bid.number);
  assert.deepEqual(numbers(filterBidEntries(entries, '')), [1, 2, 3]);
  assert.deepEqual(numbers(filterBidEntries(entries, '  bw-002 ')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, 'OAK RIDGE')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, 'sunroom')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, 'm. chen')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, '14 pine')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, 'patel')), [3]);
  assert.deepEqual(numbers(filterBidEntries(entries, '22 bay')), [3]);
  assert.deepEqual(numbers(filterBidEntries(entries, '', 'draft')), [1]);
  assert.deepEqual(numbers(filterBidEntries(entries, '', 'presented')), [2]);
  assert.deepEqual(numbers(filterBidEntries(entries, '', 'accepted')), [3]);
  assert.deepEqual(numbers(filterBidEntries(entries, '', 'over')), [3]);
  assert.deepEqual(numbers(filterBidEntries(entries, 'patel', 'draft')), []);
  assert.deepEqual(numbers(filterBidEntries(entries, 'zzz')), []);
});
