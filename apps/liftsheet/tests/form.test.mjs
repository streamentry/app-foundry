import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineTotalMinor, parseLineFields, parseVehicleFields, previewLineTotal } from '../src/domain/index.ts';
import { TODAY } from './helpers.mjs';

const base = { id: 'l1', inspectionId: 'ins1', itemId: 'ins1_s0', position: 0, description: 'Front pads', kind: 'labor', hours: '', rate: '', qty: '', amount: '', markup: '' };

test('labor fields become minutes and a rate', () => {
  const l = parseLineFields({ ...base, hours: '1:30', rate: '120' });
  assert.deepEqual([l.kind, l.minutes, l.rateMinor, l.qtyHundredths, l.unitMinor, l.markupBps, l.decision], ['labor', 90, 12_000, 0, 0, 0, 'pending']);
  assert.equal(lineTotalMinor(l), 18_000);
  assert.throws(() => parseLineFields({ ...base, hours: '1:30', rate: '' }), /labor rate/);
  assert.throws(() => parseLineFields({ ...base, hours: '', rate: '120' }), /labor time/i);
  assert.throws(() => parseLineFields({ ...base, hours: '1.5', rate: '120' }), /hours and minutes/);
});

test('part fields become quantity, unit cost and markup', () => {
  const l = parseLineFields({ ...base, kind: 'part', qty: '2.5', amount: '10.00', markup: '25' });
  assert.deepEqual([l.qtyHundredths, l.unitMinor, l.markupBps, l.minutes], [250, 1_000, 2_500, 0]);
  assert.equal(lineTotalMinor(l), 3_125);
  assert.equal(parseLineFields({ ...base, kind: 'part', qty: '1', amount: '5', markup: '' }).markupBps, 0);
  assert.throws(() => parseLineFields({ ...base, kind: 'part', qty: '0', amount: '5', markup: '' }), /more than zero/);
  assert.throws(() => parseLineFields({ ...base, kind: 'part', qty: '1', amount: '', markup: '' }), /unit cost/);
  assert.throws(() => parseLineFields({ ...base, kind: 'part', qty: '1', amount: '5', markup: '600' }), /markup/i);
});

test('fee and sublet fields are a single amount', () => {
  const fee = parseLineFields({ ...base, kind: 'fee', amount: '35' });
  assert.deepEqual([fee.qtyHundredths, fee.unitMinor, fee.markupBps], [100, 3_500, 0]);
  assert.equal(parseLineFields({ ...base, kind: 'sublet', amount: '250.50' }).unitMinor, 25_050);
  assert.throws(() => parseLineFields({ ...base, kind: 'fee', amount: '-5' }), RangeError);
  assert.throws(() => parseLineFields({ ...base, kind: 'fee', amount: '' }), /an amount/);
  assert.throws(() => parseLineFields({ ...base, kind: 'fee', amount: '5', description: '  ' }), /Description/);
});

test('comma-decimal devices type the same numbers', () => {
  const l = parseLineFields({ ...base, kind: 'part', qty: '2,5', amount: '10,00', markup: '12,5' }, ',');
  assert.deepEqual([l.qtyHundredths, l.unitMinor, l.markupBps], [250, 1_000, 1_250]);
});

test('previewLineTotal is null until the text is valid', () => {
  assert.equal(previewLineTotal({ ...base, hours: '1:30', rate: '120' }), 18_000);
  assert.equal(previewLineTotal({ ...base, description: '', hours: '1:30', rate: '120' }), 18_000);
  assert.equal(previewLineTotal({ ...base, hours: '1:', rate: '120' }), null);
  assert.equal(previewLineTotal({ ...base, kind: 'fee', amount: 'abc' }), null);
});

const vehicle = { customerName: 'D. Okafor', phone: '555', year: '2019', make: 'Honda', model: 'Civic', plate: '', vin: '', odometer: '84200', notes: '', inspectedOn: TODAY, taxPercent: '' };

test('vehicle fields become validated numbers', () => {
  const f = parseVehicleFields(vehicle);
  assert.deepEqual([f.year, f.odometer, f.taxBps], [2019, 84_200, 0]);
  assert.equal(parseVehicleFields({ ...vehicle, year: '', odometer: '', taxPercent: '8.25' }).taxBps, 825);
  assert.equal(parseVehicleFields({ ...vehicle, year: ' ', odometer: ' ' }).year, null);
  assert.throws(() => parseVehicleFields({ ...vehicle, year: '20x9' }), /Year must be a whole number/);
  assert.throws(() => parseVehicleFields({ ...vehicle, odometer: '84,200' }), /Odometer must be a whole number/);
  assert.throws(() => parseVehicleFields({ ...vehicle, odometer: '1.5' }), /whole number/);
  assert.throws(() => parseVehicleFields({ ...vehicle, taxPercent: '101' }), /tax rate/i);
});
