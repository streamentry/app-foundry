/**
 * Draws Wingcall's icons: two curtain edges, and between them a clock hand over the rule of the prompt book. Original shapes,
 * nothing traced. Run: npm run icons -w @foundry/wingcall
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = fileURLToPath(new URL('../assets/', import.meta.url));
const CUE = '#0A5F59';
const DEEP = '#07403C';
const PAGE = '#F2F4F1';
const AMBER = '#EDBE5A';
const INK = '#12201F';

/** One curtain, drawn for the left side: three folds that swing out toward the floor. */
const fold = (x, w, color) =>
  `<path d="M0 0 H${x + w} C ${x + w - 20} 360 ${x + w - 90} 640 ${x + w - 190} 1024 H0 Z" fill="${color}"/>`;
const curtain = fold(250, 110, DEEP) + fold(150, 110, CUE) + fold(40, 110, DEEP);

/** The hour and the act: a hand that points at a block, on the rule of the timeline. */
const clock = `
  <g stroke-linecap="round" fill="none">
    <path d="M512 236 A 276 276 0 1 1 511 236" stroke="${INK}" stroke-width="34"/>
    <path d="M512 512 V336" stroke="${INK}" stroke-width="44"/>
    <path d="M512 512 L640 590" stroke="${AMBER}" stroke-width="58"/>
  </g>
  <circle cx="512" cy="512" r="38" fill="${INK}"/>`;

const svg = (inside, ground = '') =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${ground}${inside}</svg>`,
  );
const save = (image, name) => image.png({ compressionLevel: 9 }).toFile(`${out}${name}.png`);
const curtains = `${curtain}<g transform="translate(1024 0) scale(-1 1)">${curtain}</g>`;

mkdirSync(out, { recursive: true });
await save(
  sharp(
    svg(
      `<g transform="translate(512 512) scale(.92) translate(-512 -512)">${clock}</g>${curtains}`,
      `<rect width="1024" height="1024" fill="${PAGE}"/>`,
    ),
  ).flatten({ background: PAGE }),
  'icon',
);
// The outer third of an adaptive icon can be cut off, so there the clock stands alone between two narrow curtains.
await save(
  sharp(
    svg(`<g transform="translate(512 512) scale(.62) translate(-512 -512)">${clock}
      <path d="M150 150 C 230 400 210 700 90 900" stroke="${CUE}" stroke-width="70" fill="none" stroke-linecap="round"/>
      <path d="M874 150 C 794 400 814 700 934 900" stroke="${CUE}" stroke-width="70" fill="none" stroke-linecap="round"/></g>`),
  ),
  'icon-adaptive-foreground',
);
// Status bar: white shapes only. The rule and three blocks of different height.
await save(
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><g fill="#fff"><rect x="14" y="8" width="8" height="80" rx="4"/><rect x="28" y="10" width="54" height="16" rx="5"/><rect x="28" y="33" width="54" height="32" rx="5"/><rect x="28" y="72" width="54" height="14" rx="5"/></g></svg>`,
    ),
  ),
  'notification-icon',
);
console.log('icon, icon-adaptive-foreground, notification-icon');
