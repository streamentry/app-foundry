import { inflateSync } from 'node:zlib';

const CHANNELS = { 0: 1, 2: 3, 4: 2, 6: 4 };
const HEADER_BYTES = 8;

/** The size, bytes per pixel and joined picture data of a PNG. */
function read(png) {
  const [width, height, depth, color, interlaced] = [png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25], png[28]];
  const pixel = (CHANNELS[color] * depth) / 8;
  if (!(pixel >= 1) || interlaced) throw new Error(`PNG of an unsupported kind: colour type ${color}, depth ${depth}, interlace ${interlaced}`);
  const data = [];
  for (let at = HEADER_BYTES; at < png.length; at += 12 + png.readUInt32BE(at)) {
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT') data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  return { width, height, pixel, packed: inflateSync(Buffer.concat(data)) };
}

/** What a PNG row filter adds to a byte, from the bytes to its left (a), above (b) and above left (c). */
const PREDICT = [
  () => 0,
  (a) => a,
  (_a, b) => b,
  (a, b) => (a + b) >> 1,
  (a, b, c) => {
    const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
    if (pa <= pb && pa <= pc) return a;
    return pb <= pc ? b : c;
  },
];

/** The rows of a PNG from the top, as plain pixel bytes, with the number of bytes in a pixel. Not for interlaced files. */
export function pngRows(png) {
  const { width, height, pixel, packed } = read(png);
  const stride = width * pixel;
  const rows = [];
  let above = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1);
    const predict = PREDICT[packed[start]];
    const row = Buffer.alloc(stride);
    for (let i = 0; i < stride; i += 1) {
      const inside = i >= pixel;
      row[i] = packed[start + 1 + i] + predict(inside ? row[i - pixel] : 0, above[i], inside ? above[i - pixel] : 0);
    }
    rows.push(row);
    above = row;
  }
  return { rows, pixel };
}
