import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addItem,
  assertNumberIntegrity,
  closeInspection,
  createInspection,
  customerMessage,
  decideLine,
  deleteInspection,
  filterSummaries,
  formatNumber,
  makeInspection,
  phoneDigits,
  reopenInspection,
  setGrade,
  smsUrl,
  sortSummaries,
  STARTER_SYSTEMS,
  summarize,
  telUrl,
  unaccountedNumbers,
  updateVehicle,
  vehicleLabel,
  vehicleTag,
} from '../src/domain/index.ts';
import {
  feeLine,
  fresh,
  laborLine,
  partLine,
  record,
  settings,
  TODAY,
  vehicleFields,
} from './helpers.mjs';

test('a new inspection takes the next number and ten editable starter systems', () => {
  const r = fresh(7);
  assert.equal(r.inspection.number, 7);
  assert.equal(r.nextNumber, 8);
  assert.equal(r.inspection.status, 'open');
  assert.equal(r.inspection.currency, 'USD');
  assert.equal(r.inspection.odometerUnit, 'mi');
  assert.equal(r.items.length, 10);
  assert.deepEqual(
    r.items.map((i) => i.name),
    STARTER_SYSTEMS.map((s) => s.name),
  );
  assert.ok(r.items.every((i) => i.grade === 'ungraded' && i.inspectionId === 'ins1'));
  assert.equal(new Set(r.items.map((i) => i.id)).size, 10);
});

test('starter systems are the ten generic headings from the brief', () => {
  assert.deepEqual(
    STARTER_SYSTEMS.map((s) => s.name),
    [
      'Brakes',
      'Tires',
      'Suspension',
      'Steering',
      'Fluids',
      'Battery and charging',
      'Lights',
      'Belts and hoses',
      'Exhaust',
      'Body and glass',
    ],
  );
});

test('document numbers format and the counter never goes backwards', () => {
  assert.equal(formatNumber(7), 'LS-0007');
  assert.equal(formatNumber(12_345), 'LS-12345');
  const a = fresh(1, {}, 'a');
  const b = createInspection(a.nextNumber, vehicleFields(), settings, TODAY, 'b');
  assert.deepEqual([a.inspection.number, b.inspection.number, b.nextNumber], [1, 2, 3]);
  assert.throws(() => createInspection(0, vehicleFields(), settings, TODAY), RangeError);
  assert.throws(
    () => createInspection(1_000_000, vehicleFields(), settings, TODAY),
    /No more document numbers/,
  );
});

test('a deleted inspection leaves its number as a tombstone that is never reused', () => {
  const a = fresh(1, {}, 'a');
  const t = deleteInspection(a.inspection, TODAY);
  assert.deepEqual(t, { number: 1, deletedOn: TODAY });
  const next = createInspection(a.nextNumber, vehicleFields(), settings, TODAY, 'b');
  assert.equal(next.inspection.number, 2);
  assert.deepEqual(unaccountedNumbers(next.nextNumber, [next.inspection], [t]), []);
  assert.deepEqual(unaccountedNumbers(5, [next.inspection], [t]), [3, 4]);
  assert.deepEqual(unaccountedNumbers(1, [], []), []);
});

test('number integrity rejects reuse, duplicates and a counter that would reuse a number', () => {
  const one = fresh(1, {}, 'a').inspection;
  const two = fresh(2, {}, 'b').inspection;
  assertNumberIntegrity(3, [one, two], []);
  assertNumberIntegrity(4, [one, two], [{ number: 3, deletedOn: TODAY }]);
  assert.throws(() => assertNumberIntegrity(3, [one, { ...two, number: 1 }], []), /share a number/);
  assert.throws(
    () => assertNumberIntegrity(3, [one], [{ number: 1, deletedOn: TODAY }]),
    /also in use/,
  );
  assert.throws(
    () =>
      assertNumberIntegrity(
        4,
        [],
        [
          { number: 2, deletedOn: TODAY },
          { number: 2, deletedOn: TODAY },
        ],
      ),
    /twice/,
  );
  assert.throws(() => assertNumberIntegrity(2, [one, two], []), /reuse a number/);
  assert.throws(
    () => assertNumberIntegrity(2, [], [{ number: 5, deletedOn: TODAY }]),
    /reuse a number/,
  );
});

test('an inspection needs something that identifies the vehicle and sane fields', () => {
  const base = fresh().inspection;
  assert.throws(
    () => makeInspection({ ...base, make: '', model: '', plate: '', vin: '' }),
    /at least a make/,
  );
  assert.equal(
    makeInspection({ ...base, make: '', model: '', plate: '', vin: 'abc123' }).vin,
    'ABC123',
  );
  assert.throws(() => makeInspection({ ...base, year: 1899 }), /Year/);
  assert.throws(() => makeInspection({ ...base, odometer: -1 }), /Odometer/);
  assert.throws(() => makeInspection({ ...base, odometer: 1.5 }), /Odometer/);
  assert.throws(() => makeInspection({ ...base, taxBps: 10_001 }), /Tax rate/);
  assert.throws(() => makeInspection({ ...base, currency: 'US' }), /Currency/);
  assert.throws(() => makeInspection({ ...base, inspectedOn: '2026-13-01' }), RangeError);
  assert.throws(() => makeInspection({ ...base, make: 'x'.repeat(81) }), /too long/);
  assert.equal(makeInspection({ ...base, currency: 'cad' }).currency, 'CAD');
  assert.equal(makeInspection({ ...base, odometer: null, year: null }).odometer, null);
});

test('the tax rate cannot change while a line has a customer decision', () => {
  const a = fresh(4).inspection;
  const decided = decideLine(feeLine(), 'approved', record());
  assert.throws(
    () => updateVehicle(a, vehicleFields({ taxBps: 700 }), [decided]),
    /Reopen decided lines/,
  );
  assert.equal(updateVehicle(a, vehicleFields({ taxBps: 0 }), [decided]).taxBps, 0);
  assert.equal(updateVehicle(a, vehicleFields({ taxBps: 700 }), [feeLine()]).taxBps, 700);
});

test('editing the vehicle keeps its number, status and currency', () => {
  const a = fresh(4).inspection;
  const u = updateVehicle(a, vehicleFields({ model: 'Accord', taxBps: 700 }));
  assert.equal(u.model, 'Accord');
  assert.equal(u.taxBps, 700);
  assert.equal(u.number, 4);
  assert.equal(u.status, 'open');
  assert.equal(u.currency, 'USD');
});

test('labels and tags describe the car', () => {
  const i = fresh().inspection;
  assert.equal(vehicleLabel(i), '2019 Honda Civic');
  assert.equal(vehicleTag(i), 'ABC 123');
  const v = makeInspection({
    ...i,
    plate: '',
    vin: '1M8GDM9AXKP042788',
    year: null,
    make: '',
    model: '',
  });
  assert.equal(vehicleLabel(v), '1M8GDM9AXKP042788');
  assert.equal(vehicleTag(v), 'VIN …042788');
});

test('grading is only ever set by the user and OK needs no estimate lines', () => {
  const { items } = fresh();
  const brakes = items[0];
  assert.equal(brakes.grade, 'ungraded');
  assert.equal(setGrade(brakes, 'fix', []).grade, 'fix');
  assert.equal(setGrade(brakes, 'ok', []).grade, 'ok');
  const fix = setGrade(brakes, 'fix', []);
  assert.throws(() => setGrade(fix, 'ok', [laborLine()]), /Remove this system/);
  assert.throws(() => setGrade(fix, 'ungraded', [laborLine()]), /Remove this system/);
  assert.equal(setGrade(fix, 'watch', [laborLine()]).grade, 'watch');
  assert.throws(() => setGrade(brakes, 'great', []), /Grade/);
});

test('added systems go to the end of the rail and start ungraded', () => {
  const { items } = fresh();
  const extra = addItem('ins1', items, '  Wipers ', 'x1');
  assert.equal(extra.position, 10);
  assert.equal(extra.name, 'Wipers');
  assert.equal(extra.glyph, 'generic');
  assert.equal(extra.grade, 'ungraded');
  assert.throws(() => addItem('ins1', items, '   ', 'x2'), /required/);
  assert.equal(addItem('ins1', [], 'First', 'x3').position, 0);
});

test('inspection status: open to done and back, nothing else', () => {
  const i = fresh().inspection;
  const done = closeInspection(i);
  assert.equal(done.status, 'done');
  assert.throws(() => closeInspection(done), /already done/);
  assert.equal(reopenInspection(done).status, 'open');
  assert.throws(() => reopenInspection(i), /already open/);
});

test('summary counts grades and lines awaiting a decision', () => {
  const { inspection, items } = fresh(1, { taxBps: 825 });
  const graded = items.map((it, n) =>
    n === 0
      ? setGrade(it, 'fix', [])
      : n === 1
        ? setGrade(it, 'watch', [])
        : n < 5
          ? setGrade(it, 'ok', [])
          : it,
  );
  const lines = [laborLine(), decideLine(partLine(), 'approved', record()), feeLine()];
  const s = summarize(inspection, graded, lines);
  assert.deepEqual(s.counts, { ungraded: 5, ok: 3, watch: 1, fix: 1 });
  assert.equal(s.awaiting, 2);
  assert.equal(s.totals.approved.total, 3_383);
  assert.equal(s.totals.pending.count, 2);
});

test('open inspections sort first, newest number first', () => {
  const mk = (n, status) => ({ inspection: { number: n, status } });
  const sorted = sortSummaries([mk(1, 'open'), mk(2, 'done'), mk(3, 'open'), mk(4, 'done')]);
  assert.deepEqual(
    sorted.map((s) => s.inspection.number),
    [3, 1, 4, 2],
  );
});

test('phone helpers keep digits and build sms and tel links', () => {
  assert.equal(phoneDigits('(555) 010-0199'), '5550100199');
  assert.equal(phoneDigits(' +44 20 7946 0000 '), '+442079460000');
  assert.equal(telUrl('(555) 010-0199'), 'tel:5550100199');
  assert.equal(telUrl('call me'), null);
  assert.equal(smsUrl('555 0100', 'Hi & bye', 'ios'), 'sms:5550100&body=Hi%20%26%20bye');
  assert.equal(smsUrl('555 0100', 'Hi', 'android'), 'sms:5550100?body=Hi');
});

test('the customer message states figures only', () => {
  const { inspection } = fresh(3, { taxBps: 825 });
  const lines = [decideLine(laborLine(), 'approved', record()), feeLine()];
  const text = customerMessage(inspection, lines, settings, 'en-US');
  assert.match(text, /^Rivera Mobile Repair: estimate LS-0003 for your 2019 Honda Civic\./);
  assert.match(text, /Awaiting your decision: \$37\.89 \(1 item\)\./);
  assert.match(text, /Approved so far: \$194\.85\./);
  assert.match(text, /Reply to approve or decline each item\.$/);
  assert.doesNotMatch(text, /safe|roadworthy|certif/i);
});

test('home search and summary filters find vehicles by number, vehicle, plate, VIN, customer and phone digits', () => {
  const a = fresh(
    1,
    {
      customerName: 'D. Okafor',
      plate: 'ABC 123',
      phone: '(555) 010-0199',
      vin: '',
      year: 2019,
      make: 'Honda',
      model: 'Civic',
    },
    'a',
  );
  const b = fresh(
    2,
    {
      customerName: 'M. Chen',
      plate: 'XYZ 987',
      phone: '(555) 011-0200',
      vin: '1M8GDM9AXKP042788',
      year: 2021,
      make: 'Toyota',
      model: 'Camry',
    },
    'b',
  );
  const c = fresh(
    3,
    {
      customerName: 'S. Patel',
      plate: '',
      phone: '+1 555 012 0300',
      vin: '',
      year: 2017,
      make: 'Ford',
      model: 'F-150',
    },
    'c',
  );
  const openA = summarize(a.inspection, a.items, []);
  const doneWithAwaiter = summarize(closeInspection(b.inspection), b.items, [
    feeLine({ id: 'lb', inspectionId: 'b' }),
  ]);
  const openC = summarize(c.inspection, c.items, []);
  const list = [openA, doneWithAwaiter, openC];
  assert.deepEqual(
    filterSummaries(list, '').map((s) => s.inspection.number),
    [1, 2, 3],
  );
  assert.deepEqual(
    filterSummaries(list, '  ls-0002 ').map((s) => s.inspection.customerName),
    ['M. Chen'],
  );
  assert.deepEqual(
    filterSummaries(list, 'CIVIC').map((s) => s.inspection.customerName),
    ['D. Okafor'],
  );
  assert.deepEqual(
    filterSummaries(list, 'camry').map((s) => s.inspection.customerName),
    ['M. Chen'],
  );
  assert.deepEqual(
    filterSummaries(list, 'xyz 987').map((s) => s.inspection.customerName),
    ['M. Chen'],
  );
  assert.deepEqual(
    filterSummaries(list, 'KP042788').map((s) => s.inspection.customerName),
    ['M. Chen'],
  );
  assert.deepEqual(
    filterSummaries(list, '555 012').map((s) => s.inspection.customerName),
    ['S. Patel'],
  );
  assert.deepEqual(
    filterSummaries(list, 'okafor').map((s) => s.inspection.customerName),
    ['D. Okafor'],
  );
  assert.deepEqual(
    filterSummaries(list, '', 'open').map((s) => s.inspection.number),
    [1, 3],
  );
  assert.deepEqual(
    filterSummaries(list, '', 'awaiting').map((s) => s.inspection.number),
    [2],
  );
  assert.deepEqual(filterSummaries(list, 'chen', 'open'), []);
  assert.deepEqual(
    filterSummaries(list, '555 011', 'awaiting').map((s) => s.inspection.number),
    [2],
  );
  assert.deepEqual(filterSummaries(list, 'zzz'), []);
});
