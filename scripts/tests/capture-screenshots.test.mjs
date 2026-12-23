import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appleLocale, looksBlank } from '../store/capture-screenshots.mjs';

/** A PNG header for an image of this size, padded to the file size a simulator capture had. */
function png(width, height, bytes) {
  const file = Buffer.alloc(bytes);
  file.writeUInt32BE(width, 16);
  file.writeUInt32BE(height, 20);
  return file;
}

test('a capture taken before the app has drawn anything is recognised', () => {
  // Measured: three blank captures from a busy Mac, then the smallest three of 260 real screens.
  for (const bytes of [87_056, 87_536, 88_120]) assert.equal(looksBlank(png(1320, 2868, bytes)), true, String(bytes));
  for (const bytes of [206_056, 214_182, 215_149]) assert.equal(looksBlank(png(1320, 2868, bytes)), false, String(bytes));
});

test('a language gets the region most of its speakers live in', () => {
  assert.equal(appleLocale('pt-BR'), 'pt_BR');
  assert.equal(appleLocale('ja'), 'ja_JP');
});
