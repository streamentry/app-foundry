/**
 * Draws Skeinlot's icons from code: a twisted skein with a lot tag tied to it. Original artwork, nothing traced.
 * Run from the repository root or here: npm run art -w @foundry/skeinlot
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const assets = fileURLToPath(new URL('../assets/', import.meta.url));
const MADDER = '#A3274F';
const DEEP = '#7C1A3A';
const WOOL = '#F6EBDD';
const SHADOW = '#D9C3B4';
const PAPER = '#FFFFFF';
const INK = '#2A1E2E';

/** One turn of the twist: a slanted, full strand with three lines of ply. */
function turn(cx, cy, { fill, line, outline }) {
  const ply = [-26, 0, 26]
    .map((d) => `<path d="M${d - 18} -150 C ${d + 26} -60 ${d + 26} 60 ${d - 18} 150" />`)
    .join('');
  return `<g transform="translate(${cx} ${cy}) rotate(28)">
    <ellipse rx="74" ry="172" fill="${fill}" stroke="${outline}" stroke-width="14"/>
    <g clip-path="url(#strand)" fill="none" stroke="${line}" stroke-width="11" stroke-linecap="round">${ply}</g>
  </g>`;
}

/** The skein lies across the picture and sags a little in the middle; its ends are the loops of the hank. */
function skein(colors) {
  const turns = Array.from({ length: 6 }, (_, i) => {
    const t = (i - 2.5) / 2.5;
    return turn(512 + t * 250, 452 - t * t * 34, colors);
  });
  const loop = (x, flip) =>
    `<ellipse cx="${x}" cy="414" rx="58" ry="92" transform="rotate(${flip * 24} ${x} 414)" fill="none" stroke="${colors.outline}" stroke-width="58"/>
     <ellipse cx="${x}" cy="414" rx="58" ry="92" transform="rotate(${flip * 24} ${x} 414)" fill="none" stroke="${colors.fill}" stroke-width="32"/>`;
  return loop(206, -1) + loop(818, 1) + turns.join('');
}

/** The tag hangs from a thread and carries the running stitch that marks held yarn in the app. */
function tag({ paper, ink, stitch }) {
  return `<g transform="translate(640 742) rotate(-12)">
    <path d="M-150 -62 L-104 -108 H150 Q168 -108 168 -90 V90 Q168 108 150 108 H-104 L-150 62 Z" fill="${paper}" stroke="${ink}" stroke-width="14" stroke-linejoin="round"/>
    <circle cx="-88" cy="0" r="20" fill="${ink}"/>
    <g stroke="${stitch}" stroke-width="20" stroke-linecap="round">
      <path d="M-22 -34 H18 M56 -34 H96"/><path d="M-22 34 H18 M56 34 H96"/>
    </g>
  </g>
  <path d="M572 560 C 588 640 530 680 554 760" fill="none" stroke="${ink}" stroke-width="13" stroke-linecap="round"/>`;
}

const svg = (body, ground = '') =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><clipPath id="strand"><ellipse rx="66" ry="164"/></clipPath>${ground}${body}</svg>`,
  );
const picture =
  skein({ fill: WOOL, line: SHADOW, outline: DEEP }) +
  tag({ paper: PAPER, ink: INK, stitch: MADDER });
const scaled = (body, scale) =>
  `<g transform="translate(512 512) scale(${scale}) translate(-512 -540)">${body}</g>`;

mkdirSync(assets, { recursive: true });
const png = { compressionLevel: 9 };
await sharp(svg(scaled(picture, 1.08), `<rect width="1024" height="1024" fill="${MADDER}"/>`))
  .flatten({ background: MADDER })
  .png(png)
  .toFile(`${assets}icon.png`);
// Android crops the outer third of an adaptive icon, so the picture stays inside the middle.
await sharp(svg(scaled(picture, 0.64)))
  .png(png)
  .toFile(`${assets}icon-adaptive-foreground.png`);

// Status bar icon: white shapes only. Three skeins and the stitch under two of them.
const mark = [0, 1, 2]
  .map((i) => `<rect x="${4 + i * 31}" y="26" width="26" height="30" rx="13" fill="#fff"/>`)
  .join('');
const stitches = [0, 1]
  .map((i) => `<rect x="${4 + i * 31}" y="66" width="26" height="8" rx="4" fill="#fff"/>`)
  .join('');
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">${mark}${stitches}</svg>`,
  ),
)
  .png(png)
  .toFile(`${assets}notification-icon.png`);
console.log('drawn: icon.png, icon-adaptive-foreground.png, notification-icon.png');
