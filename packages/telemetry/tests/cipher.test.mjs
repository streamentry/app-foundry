import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { base64urlDecode, utf8Encode } from '../src/encoding.ts';
import { nobleCipher, sealEnvelope, wireAad } from '../src/cipher.ts';
import { decryptEnvelope, realRandom } from './helpers.mjs';

// Fixture copied unchanged from the telemetry service repository: sdk/protocol/vector.json.
// Test-only key and fixed nonce. Never use a fixed nonce in production.
const vector = JSON.parse(readFileSync(new URL('./fixtures/vector.json', import.meta.url), 'utf8'));

test('AAD is exactly the service string', () => {
  assert.equal(Buffer.from(wireAad(vector.kid)).toString('utf8'), vector.aad);
});

test('pure-JS AES-256-GCM reproduces the cross-language test vector byte for byte', () => {
  const sealed = nobleCipher.seal(
    base64urlDecode(vector.key),
    base64urlDecode(vector.nonce),
    utf8Encode(vector.aad),
    utf8Encode(vector.plaintext),
  );
  assert.equal(Buffer.from(sealed).toString('base64url'), vector.ciphertext);
  // 16-byte tag follows the ciphertext
  assert.equal(sealed.length, utf8Encode(vector.plaintext).length + 16);
});

test('sealEnvelope builds the outer JSON from the vector', () => {
  const envelope = sealEnvelope(nobleCipher, {
    key: base64urlDecode(vector.key),
    kid: vector.kid,
    nonce: base64urlDecode(vector.nonce),
    plaintext: utf8Encode(vector.plaintext),
  });
  assert.deepEqual(envelope, {
    v: 1,
    kid: vector.kid,
    nonce: vector.nonce,
    ciphertext: vector.ciphertext,
  });
});

test('an independent OpenSSL implementation decrypts our output with random nonces', () => {
  const key = Uint8Array.from({ length: 32 }, (_, i) => i);
  const random = realRandom();
  for (const text of [
    '{}',
    '{"a":"é€😀"}',
    JSON.stringify({ events: Array.from({ length: 200 }, (_, i) => ({ i })) }),
  ]) {
    const envelope = sealEnvelope(nobleCipher, {
      key,
      kid: 'v1',
      nonce: random.bytes(12),
      plaintext: utf8Encode(text),
    });
    assert.equal(envelope.v, 1);
    assert.equal(base64urlDecode(envelope.nonce).length, 12);
    assert.deepEqual(decryptEnvelope(envelope, Buffer.from(key)), JSON.parse(text));
  }
});

test('a wrong kid breaks authentication (AAD is bound)', () => {
  const key = Uint8Array.from({ length: 32 }, (_, i) => i);
  const envelope = sealEnvelope(nobleCipher, {
    key,
    kid: 'v1',
    nonce: new Uint8Array(12).fill(7),
    plaintext: utf8Encode('{}'),
  });
  assert.throws(() => decryptEnvelope({ ...envelope, kid: 'v2' }, Buffer.from(key)));
});

test('rejects bad key, nonce and kid before encrypting', () => {
  assert.throws(
    () =>
      sealEnvelope(nobleCipher, {
        key: new Uint8Array(16),
        kid: 'v1',
        nonce: new Uint8Array(12),
        plaintext: utf8Encode('{}'),
      }),
    /key/,
  );
  assert.throws(
    () =>
      sealEnvelope(nobleCipher, {
        key: new Uint8Array(32),
        kid: 'v1',
        nonce: new Uint8Array(8),
        plaintext: utf8Encode('{}'),
      }),
    /nonce/,
  );
  assert.throws(
    () =>
      sealEnvelope(nobleCipher, {
        key: new Uint8Array(32),
        kid: 'bad kid!',
        nonce: new Uint8Array(12),
        plaintext: utf8Encode('{}'),
      }),
    /kid/,
  );
});
