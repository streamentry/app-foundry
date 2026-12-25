/**
 * Draws Cutweigh's pictures from code: a cleaver whose blade is the block bar of the app, three quarters filled.
 * Original artwork, nothing traced. Run: npm run art -w @foundry/cutweigh
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = fileURLToPath(new URL('../assets/', import.meta.url));
const DAY = {
  ground: '#2C2A27',
  steel: '#F3E9D8',
  cut: '#2C2A27',
  byproduct: '#8B6426',
  grip: '#A3262D',
  pin: '#F3E9D8',
};
const ON_PAPER = { ...DAY, steel: '#FBF6EA', edge: '#241C15', pin: '#FBF6EA' };
const ON_BOARD = {
  ...DAY,
  steel: '#F3F1E9',
  cut: '#1D2427',
  grip: '#F0968C',
  pin: '#1D2427',
  edge: '#F3F1E9',
};

/** The blade is 560 wide and 330 high with its corner at 0,0; the handle runs on from its top edge. */
const BLADE = 'M10 0 H550 Q560 0 560 10 V300 Q560 330 530 330 H40 Q0 330 0 290 V10 Q0 0 10 0 Z';
function cleaver({ steel, cut, byproduct, grip, pin, edge }) {
  const rim = edge ? `stroke="${edge}" stroke-width="14"` : '';
  const stripes = [0, 1, 2, 3].map(
    (i) => `<rect x="${288 + i * 34}" y="120" width="17" height="106" fill="${byproduct}"/>`,
  );
  return `<g transform="translate(512 512) rotate(-32) translate(-400 -165)">
    <path d="M552 18 H800 Q836 18 836 54 V66 Q836 102 800 102 H552 Z" fill="${grip}"/>
    <circle cx="640" cy="60" r="13" fill="${pin}"/><circle cx="750" cy="60" r="13" fill="${pin}"/>
    <path d="${BLADE}" fill="${steel}" ${rim}/>
    <rect x="44" y="120" width="230" height="106" fill="${cut}"/>
    ${stripes.join('')}
    <path d="M44 120 H516 V226 H44 Z" fill="none" stroke="${cut}" stroke-width="14"/>
  </g>`;
}

const picture = (body, { ground, scale = 1 } = {}) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${ground ? `<rect width="1024" height="1024" fill="${ground}"/>` : ''}
    <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${body}</g></svg>`);
const save = (svg, name, size = 1024) => {
  const image = sharp(svg).resize(size, size);
  return image.png({ compressionLevel: 9 }).toFile(`${out}${name}`);
};

mkdirSync(out, { recursive: true });
// The App Store refuses an icon with an alpha channel.
await sharp(picture(cleaver(DAY), { ground: DAY.ground, scale: 1.02 }))
  .flatten({ background: DAY.ground })
  .png({ compressionLevel: 9 })
  .toFile(`${out}icon.png`);
// Launchers cut an adaptive icon down to its middle 61%.
await save(picture(cleaver(DAY), { scale: 0.62 }), 'icon-adaptive-foreground.png');
await save(picture(cleaver(ON_PAPER), { scale: 1.02 }), 'splash.png', 600);
await save(picture(cleaver(ON_BOARD), { scale: 1.02 }), 'splash-dark.png', 600);
// Android's status bar shows the shape only: the block bar, filled, striped and open.
const bar = `<g fill="#fff"><path d="M4 26 H92 V70 H4 Z M10 32 V64 H86 V32 Z" fill-rule="evenodd"/>
  <rect x="10" y="32" width="32" height="32"/><rect x="47" y="32" width="5" height="32"/><rect x="57" y="32" width="5" height="32"/></g>`;
await sharp(
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">${bar}</svg>`),
)
  .png({ compressionLevel: 9 })
  .toFile(`${out}notification-icon.png`);
console.log('drawn: icon, adaptive foreground, splash for both themes, notification icon');
