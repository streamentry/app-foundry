/**
 * A plain ZIP without compression: photos do not get smaller, and any computer opens it. The reader takes only what the
 * writer makes. A file that another program packed again is recognised and said to be so.
 */
export type Entry = { readonly name: string; readonly bytes: Uint8Array };
export type ZipFailure = 'not_ours' | 'damaged' | 'packed_again';
export type ZipRead =
  | { readonly ok: true; readonly files: ReadonlyMap<string, Uint8Array> }
  | { readonly ok: false; readonly why: ZipFailure };

const TABLE = Uint32Array.from({ length: 256 }, (_, start) => {
  let c = start;
  for (let bit = 0; bit < 8; bit += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1)
    c = (TABLE[(c ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const LOCAL_SIZE = 30;
const CENTRAL_SIZE = 46;
const END_SIZE = 22;
/** Names are UTF-8. */
const FLAGS = 0x0800;
const VERSION = 20;
/** 1 January 1980: the day a file was made is written inside it, not in the ZIP. */
const DATE = 0x0021;
const MOST_ENTRIES = 1000;

type Field = readonly [size: 2 | 4, value: number];
function header(fields: readonly Field[], tail: Uint8Array): Uint8Array {
  const length = fields.reduce((n, [size]) => n + size, 0);
  const out = new Uint8Array(length + tail.length);
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  out.set(tail, length);
  return out;
}

/** The file in pieces, so that it can be written without holding it twice in memory. */
export function zipChunks(entries: readonly Entry[]): readonly Uint8Array[] {
  const body: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let at = 0;
  for (const { name, bytes } of entries) {
    const label = new TextEncoder().encode(name);
    const shared: readonly Field[] = [
      [2, VERSION],
      [2, FLAGS],
      [2, 0],
      [2, 0],
      [2, DATE],
      [4, crc32(bytes)],
      [4, bytes.length],
      [4, bytes.length],
      [2, label.length],
      [2, 0],
    ];
    const local = header([[4, LOCAL], ...shared], label);
    index.push(
      header(
        [[4, CENTRAL], [2, VERSION], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]],
        label,
      ),
    );
    body.push(local, bytes);
    at += local.length + bytes.length;
  }
  const size = index.reduce((n, i) => n + i.length, 0);
  const count = entries.length;
  const end = header(
    [
      [4, END],
      [2, 0],
      [2, 0],
      [2, count],
      [2, count],
      [4, size],
      [4, at],
      [2, 0],
    ],
    new Uint8Array(0),
  );
  return [...body, ...index, end];
}

export function joinBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

const failed = (why: ZipFailure): ZipRead => ({ ok: false, why });

/** Reads the whole file and compares every check sum. The pieces it gives back are windows on `file`, not copies. */
export function readZip(file: Uint8Array): ZipRead {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < END_SIZE || view.getUint32(0, true) !== LOCAL) return failed('not_ours');
  const u16 = (at: number): number => view.getUint16(at, true);
  const u32 = (at: number): number => view.getUint32(at, true);
  const end = file.length - END_SIZE;
  if (u32(end) !== END) return failed('damaged');
  const count = u16(end + 10);
  const start = u32(end + 16);
  if (count > MOST_ENTRIES || u16(end + 8) !== count || start + u32(end + 12) !== end)
    return failed('damaged');

  const files = new Map<string, Uint8Array>();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let at = start;
  let next = 0;
  try {
    for (let i = 0; i < count; i += 1) {
      if (at + CENTRAL_SIZE > end || u32(at) !== CENTRAL) return failed('damaged');
      const flags = u16(at + 8);
      if (u16(at + 10) !== 0 || (flags & 0x0008) !== 0) return failed('packed_again');
      if ((flags & 0x0001) !== 0) return failed('damaged');
      const [sum, size, full] = [u32(at + 16), u32(at + 20), u32(at + 24)];
      const label = u16(at + 28);
      const local = u32(at + 42);
      const after = at + CENTRAL_SIZE + label + u16(at + 30) + u16(at + 32);
      if (after > end || size !== full || local !== next) return failed('damaged');
      if (local + LOCAL_SIZE > start || u32(local) !== LOCAL) return failed('damaged');
      if (u16(local + 26) !== label) return failed('damaged');
      const name = decoder.decode(file.subarray(at + CENTRAL_SIZE, at + CENTRAL_SIZE + label));
      const own = decoder.decode(file.subarray(local + LOCAL_SIZE, local + LOCAL_SIZE + label));
      const from = local + LOCAL_SIZE + label + u16(local + 28);
      if (own !== name || files.has(name) || from + size > start) return failed('damaged');
      const bytes = file.subarray(from, from + size);
      if (crc32(bytes) !== sum) return failed('damaged');
      files.set(name, bytes);
      next = from + size;
      at = after;
    }
  } catch {
    // A name that is not UTF-8.
    return failed('damaged');
  }
  return at === end && next === start ? { ok: true, files } : failed('damaged');
}
