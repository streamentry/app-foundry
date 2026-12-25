/**
 * Draws Hireshot's icons and the pictures for its web page: a white viewfinder frame and, slightly out of line behind it,
 * an orange one. Original artwork, nothing traced. Run: npm run art -w @foundry/hireshot
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const BLUE = '#0B5C7A';
const ORANGE = '#FF9A73';
const WHITE = '#FFFFFF';

/** Four corners of a frame around 0,0, w by h, with arms of length a. */
const corners = (w, h, a) => {
  const [x, y] = [w / 2, h / 2];
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
    .map(([sx, sy]) => `M${sx * (x - a)} ${sy * y} H${sx * x} V${sy * (y - a)}`)
    .join(' ');
};
const frame = (color, width, dash = '') =>
  `<path d="${corners(500, 520, 140)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="miter" ${dash}/>`;
/** A small digger from the side: tracks, body with cab, arm and bucket. */
const digger = (fill, glass = '') => `<g fill="${fill}">
  <rect x="-70" y="96" width="250" height="72" rx="36"/>
  <path d="M-40 82 V4 H8 V-104 H128 V4 H168 Q180 4 180 20 V82 Z"/>
  <path d="M-34 44 L-104 -96 L-150 24" fill="none" stroke="${fill}" stroke-width="38" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M-182 20 h76 l-6 66 q-50 34 -84 -10 Z"/></g>${glass && `<rect x="38" y="-74" width="60" height="62" fill="${glass}"/>`}`;
const mark = (scale) => `<g transform="translate(512 512) scale(${scale})">
  <g transform="translate(46 40) rotate(7)">${frame(ORANGE, 40)}</g>
  <g transform="translate(-22 -18)">${frame(WHITE, 44)}${digger(WHITE, BLUE)}</g></g>`;
const svg = (width, height, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
const ground = (w, h) => `<rect width="${w}" height="${h}" fill="${BLUE}"/>`;
const save = (image, path) => image.png({ compressionLevel: 9 }).toFile(here(path));

mkdirSync(here('../assets'), { recursive: true });
const icon = svg(1024, 1024, ground(1024, 1024) + mark(1.22));
await save(sharp(icon).flatten({ background: BLUE }), '../assets/icon.png');
// Android cuts away the outer third.
await save(sharp(svg(1024, 1024, mark(0.84))), '../assets/icon-adaptive-foreground.png');
await save(
  sharp(
    svg(
      96,
      96,
      `<g transform="translate(48 48) scale(0.155)">${frame(WHITE, 58)}${digger(WHITE)}</g>`,
    ),
  ),
  '../assets/notification-icon.png',
);
await save(sharp(icon).resize(256), '../../../site/public/icons/hireshot.png');
const words = (y, size, weight, color, text) =>
  `<text x="600" y="${y}" font-family="Helvetica Neue" font-weight="${weight}" font-stretch="condensed" font-size="${size}" fill="${color}">${text}</text>`;
await save(
  sharp(
    svg(
      1200,
      630,
      ground(1200, 630) +
        `<g transform="translate(20 20) scale(0.58)">${mark(1.05)}</g>` +
        words(290, 96, 800, WHITE, 'Hireshot') +
        words(360, 38, 500, WHITE, 'The same picture twice:') +
        words(408, 38, 500, ORANGE, 'going out, coming back.'),
    ),
  ),
  '../../../site/public/og/hireshot.png',
);
console.log('icons drawn');
