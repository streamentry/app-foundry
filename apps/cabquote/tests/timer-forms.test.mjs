import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('minutes convert to hours in hundredths, half up', () => {
  assert.equal(d.minutesToHundredths(60), 100);
  assert.equal(d.minutesToHundredths(45), 75);
  assert.equal(d.minutesToHundredths(47), 78); // 78.33
  assert.equal(d.minutesToHundredths(50), 83); // 83.33
  assert.equal(d.minutesToHundredths(1), 2); // 1.67
  assert.equal(d.minutesToHundredths(3), 5); // exactly 5
  assert.equal(d.minutesToHundredths(9), 15); // exactly 15
  assert.equal(d.minutesFormula(47), '47 min = 0.78 hr');
  assert.equal(d.minutesFormula(125), '125 min = 2.08 hr');
});

test('a labor line from minutes uses the confirmed minutes and the hourly rate', () => {
  const line = d.laborLineFromMinutes({ id: 'l1', minutes: 47, ratePerHourMinor: 12000, description: 'Visit labor' });
  assert.equal(line.kind, 'labor');
  assert.equal(line.unit, 'hr');
  assert.equal(line.qtyHundredths, 78);
  assert.equal(d.lineAmount(line), 9360);
  assert.throws(() => d.laborLineFromMinutes({ id: 'l1', minutes: 47, ratePerHourMinor: -1, description: 'x' }), RangeError);
});

test('minutes are strict whole numbers', () => {
  assert.equal(d.parseMinutes(' 45 '), 45);
  assert.equal(d.parseMinutes('1440'), 1440);
  for (const bad of ['', '0', '1.5', '-3', '1441', 'abc', '12345']) assert.throws(() => d.parseMinutes(bad), RangeError, bad);
});

test('timer state survives a restart and rejects garbage', () => {
  const t = { quoteId: 'q1', startedAt: '2026-12-05T09:00:00.000Z' };
  assert.deepEqual(d.parseTimer(d.serializeTimer(t)), t);
  for (const bad of [null, '', 'nope', '[]', '{"quoteId":1}', '{"quoteId":"a","startedAt":"never"}']) assert.equal(d.parseTimer(bad), null, String(bad));
});

test('elapsed time and the suggested minutes', () => {
  const start = '2026-12-05T09:00:00.000Z';
  const at = (s) => Date.parse(start) + s * 1000;
  assert.equal(d.elapsedSeconds(start, at(65)), 65);
  assert.equal(d.elapsedSeconds(start, at(-5)), 0);
  assert.equal(d.suggestedMinutes(start, at(20)), 1);
  assert.equal(d.suggestedMinutes(start, at(89)), 1);
  assert.equal(d.suggestedMinutes(start, at(90)), 2);
  assert.equal(d.suggestedMinutes(start, at(3600 * 30)), 1440);
  assert.equal(d.formatClock(309), '5:09');
  assert.equal(d.formatClock(3909), '1:05:09');
  assert.equal(d.formatClock(0), '0:00');
});

test('line form parsing with a comma-decimal device', () => {
  const form = { kind: 'labor', description: 'Hourly labor', qty: '2,5', unit: 'hr', price: '120,00' };
  const line = d.parseLineForm(form, 'l1', ',');
  assert.equal(line.qtyHundredths, 250);
  assert.equal(line.unitPriceMinor, 12000);
  assert.equal(d.parseLineForm({ ...form, qty: '2.5', price: '120.00' }, 'l1', '.').unitPriceMinor, 12000);
  const dot = { ...form, qty: '2.5', price: '120.00' };
  assert.throws(() => d.parseLineForm({ ...dot, price: '' }, 'l1', '.'), /unit price/);
  assert.throws(() => d.parseLineForm({ ...dot, price: '1.234' }, 'l1', '.'), RangeError);
  assert.throws(() => d.parseLineForm({ ...dot, qty: '0' }, 'l1', '.'), /more than zero/);
  assert.throws(() => d.parseLineForm({ ...dot, qty: '-1' }, 'l1', '.'), RangeError);
  assert.throws(() => d.parseLineForm({ ...dot, description: '' }, 'l1', '.'), /required/);
});

test('details form: discount and an optional user-entered tax rate', () => {
  assert.deepEqual(d.parseDetailsForm({ discount: '', taxOn: false, taxRate: '8.25' }, '.'), { discountMinor: 0, taxBps: 0 });
  assert.deepEqual(d.parseDetailsForm({ discount: '5', taxOn: true, taxRate: '8.25' }, '.'), { discountMinor: 500, taxBps: 825 });
  assert.deepEqual(d.parseDetailsForm({ discount: '5,50', taxOn: true, taxRate: '8,25' }, ','), { discountMinor: 550, taxBps: 825 });
  assert.throws(() => d.parseDetailsForm({ discount: '', taxOn: true, taxRate: '' }, '.'), /above 0/);
  assert.throws(() => d.parseDetailsForm({ discount: '', taxOn: true, taxRate: '101' }, '.'), RangeError);
});

test('price item, customer, acceptance and payment forms', () => {
  assert.equal(d.parseItemForm({ name: 'Service call', kind: 'fee', unit: 'ea', price: '' }, 'pi', '.').priceMinor, null);
  assert.equal(d.parseItemForm({ name: 'Service call', kind: 'fee', unit: 'ea', price: '89.5' }, 'pi', '.').priceMinor, 8950);
  assert.equal(d.STARTER_ITEMS.length, 5);
  assert.equal(d.STARTER_ITEMS[0].name, 'Service call');
  assert.throws(() => d.parseCustomerForm({ name: '', phone: '', email: '', address: '' }, 'c'), /required/);
  assert.throws(() => d.parseCustomerForm({ name: 'A', phone: '', email: 'nope', address: '' }, 'c'), /Email/);
  assert.throws(() => d.parseAcceptForm({ name: 'A', date: null, method: 'text', note: '' }), /date/);
  assert.equal(d.parseAcceptForm({ name: ' A ', date: '2026-12-05', method: 'text', note: '' }).name, 'A');
  const base = { id: 'p', quoteId: 'q', invoiceId: null, kind: 'deposit' };
  assert.equal(d.parsePaymentForm({ amount: '100', date: '2026-12-05', method: 'check', note: '' }, base, '.').amountMinor, 10000);
  assert.throws(() => d.parsePaymentForm({ amount: '', date: '2026-12-05', method: 'check', note: '' }, base, '.'), /amount/);
  assert.throws(() => d.parsePaymentForm({ amount: '5', date: null, method: 'check', note: '' }, base, '.'), /date/);
});

test('settings form', () => {
  const form = { businessName: 'Ace', phone: '', address: '', invoicePrefix: 'ace', terms: '', currency: 'usd' };
  const s = d.parseSettingsForm(form, true);
  assert.equal(s.invoicePrefix, 'ACE');
  assert.equal(s.currency, 'USD');
  assert.throws(() => d.parseSettingsForm({ ...form, currency: 'US' }, true), RangeError);
  assert.throws(() => d.parseSettingsForm({ ...form, invoicePrefix: '' }, true), RangeError);
});
