/** Dependency-free encoders, so nothing here depends on globals Hermes may lack (btoa, TextEncoder). */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LOOKUP: Record<string, number> = {};
for (let i = 0; i < ALPHABET.length; i++) LOOKUP[ALPHABET.charAt(i)] = i;

/** base64url without padding, as the service expects. */
export function base64urlEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const triple = (a << 16) | (b << 8) | c;
    out += ALPHABET.charAt((triple >> 18) & 63) + ALPHABET.charAt((triple >> 12) & 63);
    if (i + 1 < bytes.length) out += ALPHABET.charAt((triple >> 6) & 63);
    if (i + 2 < bytes.length) out += ALPHABET.charAt(triple & 63);
  }
  return out;
}

/** Strict decoder: unpadded base64url only. Throws Error('encoding') otherwise. */
export function base64urlDecode(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) throw new Error('encoding');
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < text.length; i += 4) {
    const v0 = LOOKUP[text.charAt(i)] ?? 0;
    const v1 = LOOKUP[text.charAt(i + 1)] ?? 0;
    const v2 = i + 2 < text.length ? (LOOKUP[text.charAt(i + 2)] ?? 0) : 0;
    const v3 = i + 3 < text.length ? (LOOKUP[text.charAt(i + 3)] ?? 0) : 0;
    const triple = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    out[o++] = (triple >> 16) & 255;
    if (i + 2 < text.length) out[o++] = (triple >> 8) & 255;
    if (i + 3 < text.length) out[o++] = triple & 255;
  }
  return out;
}

/** UTF-8 encoder. Lone surrogates become U+FFFD, like TextEncoder. */
export function utf8Encode(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000)
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
  }
  return Uint8Array.from(bytes);
}

/** Lowercase RFC 4122 version 4 UUID from 16 random bytes. */
export function uuidV4(random: Uint8Array): string {
  if (random.length !== 16) throw new RangeError('uuid needs 16 random bytes');
  const b = Uint8Array.from(random);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
