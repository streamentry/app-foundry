import { gcm } from '@noble/ciphers/aes.js';
import { base64urlEncode, utf8Encode } from './encoding.ts';
import type { Cipher } from './types.ts';

/**
 * Pure-JS AES-256-GCM. Hermes has no WebCrypto AES-GCM, so the browser reference client cannot run
 * there. @noble/ciphers is audited, dependency-free and checked against the service vector in tests.
 */
export const nobleCipher: Cipher = {
  seal: (key, nonce, aad, plaintext) => gcm(key, nonce, aad).encrypt(plaintext),
};

const KID = /^[A-Za-z0-9_-]{1,32}$/;

/** AAD is exactly `telemetry:v1:<kid>:POST:/v1/ingest`. */
export function wireAad(kid: string): Uint8Array {
  return utf8Encode(`telemetry:v1:${kid}:POST:/v1/ingest`);
}

export interface Envelope {
  v: 1;
  kid: string;
  nonce: string;
  ciphertext: string;
}

/** Builds the outer JSON. The nonce must be 12 fresh random bytes; never reuse one. */
export function sealEnvelope(
  cipher: Cipher,
  input: { key: Uint8Array; kid: string; nonce: Uint8Array; plaintext: Uint8Array },
): Envelope {
  if (input.key.length !== 32) throw new Error('key must be 32 bytes');
  if (input.nonce.length !== 12) throw new Error('nonce must be 12 bytes');
  if (!KID.test(input.kid)) throw new Error('invalid kid');
  const sealed = cipher.seal(input.key, input.nonce, wireAad(input.kid), input.plaintext);
  return {
    v: 1,
    kid: input.kid,
    nonce: base64urlEncode(input.nonce),
    ciphertext: base64urlEncode(sealed),
  };
}
