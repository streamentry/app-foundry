/**
 * Draws Coreturn's icons and the pictures for its web page: a yellow core tag on a wire, hazard stripes on its stub.
 * Original artwork, nothing traced. Run: npm run art -w @foundry/coreturn
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const YELLOW = '#FFC629';
const BLACK = '#14191C';
const PALE = '#F4F7F8';

/** The tag lies in a box of 720 by 400: rounded at the eyelet, square at the stub. */
const OUTLINE = 'M130 0 H696 Q720 0 720 24 V376 Q720 400 696 400 H130 Q0 400 0 200 Q0 0 130 0 Z';
const stripes = Array.from(
  { length: 6 },
  (_, i) => `<path d="M${570 + i * 72} -20 l-240 440 h38 l240 -440 Z" fill="${BLACK}"/>`,
).join('');
const tag = ({ paper, hole, ink }) => `
  <defs>
    <clipPath id="stub"><rect x="548" y="34" width="138" height="332" rx="10"/></clipPath>
  </defs>
  <path d="${OUTLINE}" fill="${paper}"/>
  <g clip-path="url(#stub)">${stripes}</g>
  <path d="M508 26 V386" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-dasharray="26 34"/>
  <circle cx="128" cy="200" r="58" fill="${hole}" stroke="${ink}" stroke-width="20"/>
  <path d="M250 150 H424 M250 250 H360" stroke="${ink}" stroke-width="44" stroke-linecap="round"/>`;
/** The wire runs through the eyelet and out of the picture. */
const WIRE = `<path d="M128 200 C 60 60 -40 -40 -20 -260" fill="none" stroke="${PALE}" stroke-width="24" stroke-linecap="round"/>`;
const picture = (scale, wire = WIRE) =>
  `<g transform="translate(512 540) rotate(-24) scale(${scale}) translate(-360 -200)">
    ${tag({ paper: YELLOW, hole: BLACK, ink: BLACK })}${wire}
  </g>`;
const svg = (width, height, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
const ground = (w, h) => `<rect width="${w}" height="${h}" fill="${BLACK}"/>`;
const save = (image, path) => image.png({ compressionLevel: 9 }).toFile(here(path));

const icon = svg(1024, 1024, ground(1024, 1024) + picture(1.12));
await save(sharp(icon).flatten({ background: BLACK }), '../assets/icon.png');
// Android cuts away the outer third.
await save(sharp(svg(1024, 1024, picture(0.74))), '../assets/icon-adaptive-foreground.png');
// Status bar: one white shape with the eyelet and the tear line cut out.
await save(
  sharp(
    svg(
      96,
      96,
      `<path fill="#fff" fill-rule="evenodd" d="M28 24 H88 Q92 24 92 28 V68 Q92 72 88 72 H28 Q4 72 4 48 Q4 24 28 24 Z M26 40 a8 8 0 1 0 0.01 0 Z M64 24 h5 v48 h-5 Z"/>`,
    ),
  ),
  '../assets/notification-icon.png',
);
await save(sharp(icon).resize(256), '../../../site/public/icons/coreturn.png');
const words = (y, size, color, text) =>
  `<text x="600" y="${y}" font-family="Avenir Next" font-weight="800" font-style="italic" font-size="${size}" fill="${color}">${text}</text>`;
await save(
  sharp(
    svg(
      1200,
      630,
      ground(1200, 630) +
        `<g transform="translate(-30 40) scale(0.55)">${picture(1.05)}</g>` +
        words(270, 84, YELLOW, 'Coreturn') +
        words(340, 38, PALE, 'Core charges, until the') +
        words(388, 38, PALE, 'money is back.'),
    ),
  ),
  '../../../site/public/og/coreturn.png',
);
console.log('drawn');
