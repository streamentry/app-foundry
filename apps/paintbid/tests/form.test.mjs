import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  emptyRoomFields, formatMinutes, normalizeDecimalInput, parseCount, parseDimension, parseMinutes, parseMoney, parseQuoteFields,
  parseRatesFields, parseRoomFields, previewRoom, quoteToFields, ratesToFields, roomToFields, formatQuantity,
} from '../src/domain/index.ts';
import { draft, room } from './helpers.mjs';

const filled = (extra = {}) => ({ ...emptyRoomFields('k1', 'Bedroom', 2), length: '12', width: '10', height: '8', ...extra });

test('dimensions parse strictly into hundredths', () => {
  assert.equal(parseDimension('12', 'Length'), 1200);
  assert.equal(parseDimension('12.5', 'Length'), 1250);
  assert.equal(parseDimension('0.05', 'Length'), 5);
  for (const bad of ['0', '', '-3', '1.234', 'abc', '10000.00', '1,5']) assert.throws(() => parseDimension(bad, 'Length'), RangeError, bad);
});

test('comma-decimal input is accepted when the device uses a comma', () => {
  assert.equal(parseDimension('12,5', 'Length', ','), 1250);
  assert.equal(parseMoney('1.250,50', ','), 125_050);
  assert.equal(normalizeDecimalInput('12,5', ','), '12.5');
  assert.equal(formatQuantity(1250, ','), '12,5');
  assert.equal(parseMinutes('1,5', ','), 90);
});

test('counts and labor time', () => {
  assert.equal(parseCount('', 'Doors'), 0);
  assert.equal(parseCount('3', 'Doors'), 3);
  assert.throws(() => parseCount('1.5', 'Doors'), /whole number/);
  assert.throws(() => parseCount('1000', 'Doors'), /whole number/);
  assert.equal(parseMinutes('1:30'), 90);
  assert.equal(parseMinutes('1.5'), 90);
  assert.equal(parseMinutes('0.33'), 20); // 19.8 minutes rounds half-up to 20
  assert.equal(parseMinutes(''), 0);
  assert.throws(() => parseMinutes('1:75'), RangeError);
  assert.throws(() => parseMinutes('-1'), RangeError);
  assert.equal(formatMinutes(85), '1:25');
});

test('a room form round-trips through fields', () => {
  const r = room();
  const fields = roomToFields(r, '.');
  assert.deepEqual(parseRoomFields(fields), r);
  assert.equal(fields.usePerimeter, true);
  assert.equal(fields.labor, '1:30');
});

test('room fields: blanks skipped, bad openings name their position, trim needs a length', () => {
  const ok = parseRoomFields(filled({ openings: [{ key: 'a', label: '', count: '', area: '' }, { key: 'b', label: 'Door', count: '2', area: '21' }] }));
  assert.equal(ok.openings.length, 1);
  assert.equal(ok.openings[0].areaHundredths, 2100);
  assert.throws(() => parseRoomFields(filled({ openings: [{ key: 'b', label: 'Door', count: '0', area: '21' }] })), /Opening 1/);
  assert.throws(() => parseRoomFields(filled({ openings: [{ key: 'b', label: 'Door', count: '1', area: '' }] })), /Opening 1/);
  assert.throws(() => parseRoomFields(filled({ usePerimeter: false, trimLength: '' })), /Trim length/);
  assert.equal(parseRoomFields(filled({ usePerimeter: false, trimLength: '60' })).trimLengthH, 6000);
  assert.throws(() => parseRoomFields(filled({ name: '' })), /Room name is required/);
  assert.throws(() => parseRoomFields(filled({ length: '' })), /Length/);
});

test('live preview waits for valid dimensions then shows the area', () => {
  assert.equal(previewRoom(filled({ length: '' })), null);
  const f = previewRoom(filled());
  assert.equal(f.grossWallsH, 35_200);
  assert.equal(f.ceilingH, 12_000);
  assert.equal(previewRoom(filled({ openings: [{ key: 'x', label: '', count: '1', area: '50' }] })).netWallsH, 30_200);
});

test('quote and rates fields parse and validate', () => {
  const q = draft();
  const header = parseQuoteFields(quoteToFields(q, '.'));
  assert.equal(header.discountMinor, 10_000);
  assert.equal(header.taxBps, 825);
  assert.equal(parseQuoteFields({ ...quoteToFields(q, '.'), discount: '', taxPercent: '' }).taxBps, 0);
  assert.throws(() => parseQuoteFields({ ...quoteToFields(q, '.'), discount: '-5' }), RangeError);
  assert.throws(() => parseQuoteFields({ ...quoteToFields(q, '.'), taxPercent: '101' }), /100 percent/);
  assert.equal(parseQuoteFields({ ...quoteToFields(q, '.'), currency: 'eur' }).currency, 'EUR');
  const rates = parseRatesFields(ratesToFields(q, '.'));
  assert.deepEqual(rates.rates, q.rates);
  assert.deepEqual(rates.paint, q.paint);
});

test('rates fields: coverage needs a container price and labor mode needs an hourly rate', () => {
  const base = ratesToFields(draft(), '.');
  assert.throws(() => parseRatesFields({ ...base, containerPrice: '' }), /price of one container/);
  assert.equal(parseRatesFields({ ...base, coverage: '', containerPrice: '' }).paint.coverageHundredths, 0);
  assert.throws(() => parseRatesFields({ ...base, laborMode: true, hourly: '' }), /hourly rate/);
  assert.equal(parseRatesFields({ ...base, laborMode: true, hourly: '55' }).hourlyRateMinor, 5500);
  assert.throws(() => parseRatesFields({ ...base, walls: '0.555' }), RangeError);
});
