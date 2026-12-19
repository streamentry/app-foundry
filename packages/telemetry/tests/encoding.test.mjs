import assert from 'node:assert/strict';
import { test } from 'node:test';
import { base64urlDecode, base64urlEncode, utf8Encode, uuidV4 } from '../src/encoding.ts';
import { UUID_V4 } from './helpers.mjs';

test('base64url matches node for every length and strips padding', () => {
  for (let n = 0; n < 70; n++) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255);
    const expected = Buffer.from(bytes).toString('base64url');
    assert.equal(base64urlEncode(bytes), expected);
    assert.deepEqual(Buffer.from(base64urlDecode(expected)), Buffer.from(bytes));
  }
  assert.ok(!base64urlEncode(new Uint8Array([251, 255, 254])).match(/[+/=]/));
});

test('base64url decode rejects characters the service would reject', () => {
  assert.throws(() => base64urlDecode('abc+'), /encoding/);
  assert.throws(() => base64urlDecode('abc='), /encoding/);
  assert.throws(() => base64urlDecode('a'), /encoding/);
});

test('utf8Encode agrees with TextEncoder including surrogate pairs and lone surrogates', () => {
  for (const text of ['', 'abc', 'é', '€', '😀 ok', 'a\ud800b', '\udc00']) {
    assert.deepEqual(Buffer.from(utf8Encode(text)), Buffer.from(new TextEncoder().encode(text)));
  }
});

test('uuidV4 sets version and variant bits and is lowercase', () => {
  const id = uuidV4(new Uint8Array(16).fill(255));
  assert.match(id, UUID_V4);
  assert.equal(id, 'ffffffff-ffff-4fff-bfff-ffffffffffff');
  assert.match(uuidV4(new Uint8Array(16)), UUID_V4);
  assert.throws(() => uuidV4(new Uint8Array(15)), RangeError);
});
