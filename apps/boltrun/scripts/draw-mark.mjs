/**
 * Boltrun's icons, drawn from numbers: a roll of cloth seen from above, a tape along its edge, two pieces chalked onto it
 * and the ring of a motif. Original artwork. Run: npm run art -w @foundry/boltrun
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const at = (name) => new URL(`../assets/${name}`, import.meta.url).pathname;
const C = {
  ground: '#15303F',
  shade: '#0E2330',
  cloth: '#F4F7F7',
  fold: '#C8D3D8',
  tape: '#F3C22F',
  ink: '#13212C',
  seat: '#BFDCEB',
  back: '#F2C9AE',
};
const rect = (x, y, w, h, fill, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const stroke = `stroke="${C.ink}" stroke-width="14" stroke-linejoin="round"`;

/** Drawn on a field of 1024 by 1024, its weight in the middle. */
function roll() {
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const long = i % 2 === 0;
    return rect(212 + (long ? 0 : 34), 340 + i * 52, long ? 78 : 44, 12, C.ink);
  }).join('');
  const stitches = [470, 730]
    .map(
      (y) =>
        `<path d="M306 ${y}H812" stroke="${C.fold}" stroke-width="11" stroke-dasharray="40 26" fill="none"/>`,
    )
    .join('');
  return [
    // The bolt the cloth comes off, with the light along its top.
    rect(176, 172, 672, 128, C.shade, 'rx="64"'),
    rect(204, 156, 616, 128, C.cloth, `rx="20" ${stroke}`),
    rect(230, 184, 564, 22, C.fold, 'rx="11"'),
    // What is unrolled.
    rect(212, 284, 600, 612, C.cloth, stroke),
    rect(212, 291, 84, 598, C.tape),
    ticks,
    rect(296, 291, 9, 598, C.ink),
    stitches,
    rect(352, 350, 268, 316, C.seat, stroke),
    rect(664, 350, 104, 220, C.back, stroke),
    `<circle cx="486" cy="508" r="60" fill="none" stroke="${C.ink}" stroke-width="16"/>`,
    `<circle cx="486" cy="508" r="13" fill="${C.ink}"/>`,
    rect(352, 742, 416, 88, C.back, stroke),
  ].join('');
}
const svg = (inside, size = 1024) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${inside}</svg>`,
  );
const sized = (scale) =>
  `<g transform="translate(512 512) scale(${scale}) translate(-512 -526)">${roll()}</g>`;

await mkdir(at(''), { recursive: true });
await sharp(svg(`${rect(0, 0, 1024, 1024, C.ground)}${sized(1.14)}`))
  .flatten({ background: C.ground })
  .png({ compressionLevel: 9, palette: true })
  .toFile(at('icon.png'));
// Android may crop everything outside the middle two thirds.
await sharp(svg(sized(0.7)))
  .png({ compressionLevel: 9, palette: true })
  .toFile(at('icon-adaptive-foreground.png'));

/** For the status bar, which only knows white: the bolt, and the cloth with two pieces cut out of it. */
const small = `<path fill="#fff" fill-rule="evenodd" d="M14 12h68v16H14zM18 34h60v50H18zM26 42v24h26V42zM58 42v24h12V42z"/>`;
await sharp(svg(small, 96)).png({ compressionLevel: 9 }).toFile(at('notification-icon.png'));
console.log('icon.png, icon-adaptive-foreground.png and notification-icon.png are drawn');
