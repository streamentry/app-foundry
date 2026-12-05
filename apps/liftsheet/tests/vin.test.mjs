import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectedCheckDigit, VIN_WARNING, vinCheckDigitOk, vinWarning } from '../src/domain/index.ts';

test('a published sample VIN passes the ISO 3779 check digit', () => {
  assert.equal(expectedCheckDigit('1M8GDM9AXKP042788'), 'X');
  assert.equal(vinCheckDigitOk('1M8GDM9AXKP042788'), true);
  assert.equal(vinCheckDigitOk('1m8gdm9axkp042788'), true);
  assert.equal(vinWarning('1M8GDM9AXKP042788'), null);
});

test('all ones is a valid VIN and a changed character fails', () => {
  assert.equal(expectedCheckDigit('11111111111111111'), '1');
  assert.equal(vinCheckDigitOk('11111111111111111'), true);
  assert.equal(vinCheckDigitOk('1M8GDM9AXKP042789'), false);
  assert.equal(vinWarning('1M8GDM9A1KP042788'), VIN_WARNING);
});

test('the warning text is the one from the design brief', () => {
  assert.equal(VIN_WARNING, 'Check digit does not match — verify the VIN');
});

test('only 17-character VINs are checked and invalid letters warn', () => {
  assert.equal(vinWarning(''), null);
  assert.equal(vinWarning('ABC123'), null);
  assert.equal(vinWarning('1M8GDM9AXKP04278'), null);
  assert.equal(expectedCheckDigit('1M8GDM9AXKP04278'), null);
  assert.equal(expectedCheckDigit('1M8GDM9AXKP04278I'), null);
  assert.equal(vinWarning('1M8GDM9AXKP04278I'), VIN_WARNING);
});
