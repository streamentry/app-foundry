/**
 * Draws the pictures of the made-up hires for store screenshots (EXPO_PUBLIC_DEMO_SEED=1): simple drawings of a mini
 * excavator, a trailer and a floor sander, once going out and once coming back from a slightly different place. Original
 * artwork, no photographs and no stock. A normal build leaves them out. Run: npm run art -w @foundry/hireshot
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const W = 720;
const H = 960;
const out = fileURLToPath(new URL('../assets/demo/', import.meta.url));
mkdirSync(out, { recursive: true });

const box = (x, y, w, h, fill, r = 0, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, stroke, width, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

const GREEN = '#2F7F56';
const DEEP = '#1F5A3D';
const STEEL = '#4A5257';
const BLACK = '#22272A';
const GLASS = '#A9C6CF';

/** Yard: fence, gravel and the light of the hour. */
const yard = (evening) => {
  const sky = evening ? '#E8C9A8' : '#C9DCE4';
  const wall = evening ? '#A98F78' : '#A8B2B5';
  const floor = evening ? '#8D7C6C' : '#9B9A92';
  const planks = Array.from({ length: 13 }, (_, i) => box(i * 60 - 20, 260, 50, 330, wall)).join(
    '',
  );
  const stones = Array.from({ length: 70 }, (_, i) =>
    dot((i * 197) % W, 610 + ((i * 89) % 350), 3 + (i % 5), i % 2 ? '#7E7B73' : '#B6B2A8'),
  ).join('');
  return box(-60, -60, W + 120, H, sky) + planks + box(-60, 580, W + 120, 460, floor) + stones;
};
const track = (x, y, w) =>
  box(x, y, w, 96, BLACK, 48) +
  Array.from({ length: Math.floor((w - 60) / 62) }, (_, i) =>
    dot(x + 52 + i * 62, y + 48, 24, STEEL),
  ).join('');
const scratch = (x, y, s = 1) =>
  line(
    `M${x} ${y} l${70 * s} ${22 * s} l${26 * s} ${-14 * s} M${x + 18 * s} ${y + 26 * s} l${56 * s} ${16 * s}`,
    '#EDEFEA',
    6 * s,
  );

const side = (flip) => (back) =>
  yard(back) +
  `<g transform="${flip ? `translate(${W} 0) scale(-1 1)` : ''}">` +
  line('M250 500 L120 300 L60 470', GREEN, 40) +
  shape('M20 470 h92 l14 84 q-60 44 -100 0 Z', STEEL) +
  track(170, 640, 430) +
  shape('M210 640 V500 Q210 480 230 480 H560 Q610 480 610 530 V640 Z', GREEN) +
  box(300, 290, 190, 200, DEEP, 12) +
  box(320, 312, 150, 130, GLASS, 6) +
  box(280, 270, 240, 26, BLACK, 8) +
  shape('M160 700 h30 v-60 h-30 Z', STEEL) +
  (back && !flip ? scratch(500, 560) : '') +
  '</g>';
const front = (rear) => (back) =>
  yard(back) +
  box(140, 650, 120, 130, BLACK, 18) +
  box(460, 650, 120, 130, BLACK, 18) +
  (rear
    ? shape('M170 460 H550 Q580 460 580 500 V660 H140 V500 Q140 460 170 460 Z', GREEN) +
      box(230, 540, 260, 70, DEEP, 10) +
      dot(180, 520, 18, '#C2352B') +
      dot(540, 520, 18, '#C2352B')
    : box(190, 480, 340, 180, GREEN, 18) + box(100, 760, 520, 60, STEEL, 8)) +
  box(230, 240, 260, 240, DEEP, 14) +
  box(254, 266, 212, 170, GLASS, 8) +
  (rear ? '' : line('M360 520 V360', GREEN, 54) + shape('M290 560 h140 l20 100 h-180 Z', STEEL)) +
  (back && !rear ? shape('M130 762 l60 0 l-20 40 Z', '#8D7C6C') : '');
const panel = (back) =>
  box(-40, -40, W + 80, H + 80, '#3A4145') +
  box(70, 160, 580, 620, '#2A3033', 24) +
  dot(230, 420, 90, '#1A1E20') +
  line('M230 420 L200 250', BLACK, 34) +
  dot(200, 240, 36, back ? '#8C3A2F' : '#C2352B') +
  dot(490, 420, 90, '#1A1E20') +
  line('M490 420 L520 250', BLACK, 34) +
  dot(520, 240, 36, '#C2352B') +
  Array.from({ length: 4 }, (_, i) =>
    box(150 + i * 110, 620, 74, 74, i === 1 ? '#C98B2B' : '#59636A', 10),
  ).join('') +
  (back ? shape('M70 700 q160 -40 300 20 t280 -20 V780 H70 Z', '#7A6A58', 'opacity="0.7"') : '');
const digits = (value) =>
  [...value]
    .map(
      (d, i) =>
        box(120 + i * 96, 400, 84, 130, i === 4 ? '#B4380F' : '#101314', 8) +
        `<text x="${162 + i * 96}" y="498" font-family="Menlo" font-size="92" font-weight="700" text-anchor="middle" fill="#F2F2EC">${d}</text>`,
    )
    .join('');
const meter = (back) =>
  box(-40, -40, W + 80, H + 80, back ? '#4B4640' : '#42484B') +
  box(70, 300, 580, 330, '#D9DAD4', 26) +
  digits(back ? '08197' : '08114') +
  `<text x="360" y="594" font-family="Helvetica Neue" font-size="40" text-anchor="middle" fill="#33383A">HOURS</text>`;
const fuel = (back) => {
  const angle = back ? -28 : 40;
  return (
    box(-40, -40, W + 80, H + 80, '#42484B') +
    dot(360, 480, 260, '#15181A') +
    dot(360, 480, 236, '#E4E4DD') +
    line('M190 560 A190 190 0 1 1 530 560', '#33383A', 14) +
    `<text x="196" y="622" font-family="Helvetica Neue" font-size="64" font-weight="700" fill="#B4380F">E</text><text x="484" y="622" font-family="Helvetica Neue" font-size="64" font-weight="700" fill="#33383A">F</text>` +
    `<g transform="rotate(${angle} 360 520)">${line('M360 520 V330', '#B4380F', 16)}</g>` +
    dot(360, 520, 30, '#15181A')
  );
};
const wear = (back) =>
  box(-40, -40, W + 80, H + 80, GREEN) +
  box(-40, 640, W + 80, 60, DEEP) +
  Array.from({ length: 6 }, (_, i) => dot(60 + i * 130, 670, 14, STEEL)).join('') +
  scratch(230, 380, 2.2) +
  dot(520, 300, 46, DEEP) +
  (back
    ? shape('M-40 860 q200 -90 420 -20 t400 -30 V1020 H-40 Z', '#7A6A58', 'opacity="0.8"')
    : '');

const trailer = {
  front: (back) =>
    yard(back) +
    box(130, 400, 460, 270, '#8E979B', 6) +
    box(150, 420, 420, 230, '#6F787C') +
    line('M360 670 L360 850', STEEL, 26) +
    dot(360, 850, 30, BLACK) +
    box(90, 600, 50, 130, BLACK, 12) +
    box(580, 600, 50, 130, BLACK, 12),
  side: (back) =>
    yard(back) +
    box(90, 460, 500, 170, '#8E979B', 6) +
    Array.from({ length: 6 }, (_, i) => box(110 + i * 80, 460, 12, 170, '#6F787C')).join('') +
    line('M590 620 H700', STEEL, 22) +
    dot(330, 680, 70, BLACK) +
    dot(330, 680, 34, '#C9CCCD') +
    shape('M240 660 A90 90 0 0 1 420 660 Z', STEEL),
  rear: (back) =>
    yard(back) +
    box(120, 420, 480, 240, '#8E979B', 6) +
    box(110, 610, 90, 44, '#C2352B', 6) +
    box(520, 610, 90, 44, '#C2352B', 6) +
    box(280, 600, 160, 54, '#F2F2EC', 4) +
    box(100, 660, 60, 110, BLACK, 12) +
    box(560, 660, 60, 110, BLACK, 12),
  floor: (back) =>
    box(-40, -40, W + 80, H + 80, '#6F787C') +
    Array.from({ length: 6 }, (_, i) =>
      box(30 + i * 114, 40, 100, 880, i % 2 ? '#A5825C' : '#98764F'),
    ).join('') +
    line('M150 260 l120 40', '#5E4630', 10) +
    dot(90, 90, 16, STEEL) +
    dot(630, 90, 16, STEEL) +
    (back ? '' : ''),
};
const room = (back) =>
  box(-40, -40, W + 80, 560, back ? '#D9D3C6' : '#E6E3DA') +
  Array.from({ length: 7 }, (_, i) =>
    box(-40 + i * 120, 500, 116, 520, (i + (back ? 1 : 0)) % 2 ? '#C39A66' : '#B98E5A'),
  ).join('') +
  box(-40, 484, W + 80, 26, '#FBFAF6');
const sander = {
  side: (back) =>
    room(back) +
    line('M250 640 L520 220', STEEL, 26) +
    line('M490 230 L570 200', BLACK, 30) +
    box(150, 610, 300, 130, '#B5482A', 26) +
    dot(210, 750, 44, BLACK) +
    dot(400, 750, 30, BLACK) +
    shape('M420 600 q110 20 110 170 h-70 q0 -90 -60 -110 Z', '#6D6A63'),
  drum: (back) =>
    box(-40, -40, W + 80, H + 80, '#3A3F42') +
    box(90, 260, 540, 440, '#B5482A', 30) +
    box(140, 360, 440, 220, '#1D2123', 20) +
    box(160, 390, 400, 160, back ? '#8B7B62' : '#A6946F', 80) +
    Array.from({ length: 9 }, (_, i) => line(`M${190 + i * 42} 400 l-20 140`, '#6E6049', 5)).join(
      '',
    ),
  cable: (back) =>
    room(back) +
    line('M160 700 C 120 520 420 480 460 620 S 260 820 220 700 S 420 560 560 700', '#D8641F', 26) +
    box(540, 670, 90, 60, BLACK, 12) +
    (back ? line('M322 545 l34 22', '#F4E9DC', 16) : ''),
};

const PICTURES = {
  'digger-front': front(false),
  'digger-left': side(false),
  'digger-rear': front(true),
  'digger-right': side(true),
  'digger-controls': panel,
  'digger-hours': meter,
  'digger-fuel': fuel,
  'digger-wear': wear,
  'trailer-front': trailer.front,
  'trailer-left': trailer.side,
  'trailer-rear': trailer.rear,
  'trailer-floor': trailer.floor,
  'sander-side': sander.side,
  'sander-drum': sander.drum,
  'sander-cable': sander.cable,
};
/** Views that are still open in the made-up hires have no second picture. */
const ONLY_OUT = [
  'digger-controls',
  'digger-hours',
  'digger-fuel',
  'trailer-front',
  'trailer-left',
  'trailer-rear',
  'trailer-floor',
];

const print = async (name, body, back) => {
  const seat = back
    ? 'translate(16 -12) rotate(1.4 360 480) scale(1.03)'
    : 'translate(-10 -14) scale(1.03)';
  const vignette = `<defs><radialGradient id="v"><stop offset="0.7" stop-opacity="0"/><stop offset="1" stop-opacity="0.16"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#v)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g transform="${seat}">${body(back)}</g>${vignette}</svg>`;
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 72, mozjpeg: true })
    .toFile(`${out}${name}-${back ? 'back' : 'out'}.jpg`);
};
for (const [name, body] of Object.entries(PICTURES)) {
  await print(name, body, false);
  if (!ONLY_OUT.includes(name)) await print(name, body, true);
}
console.log('demo pictures drawn');
