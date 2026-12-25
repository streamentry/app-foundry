/** Draws Arraytag's icons: panes of glass on a roof slope, one still to come in chalk. Run: npm run art -w @foundry/arraytag */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = (name) => fileURLToPath(new URL(`../assets/${name}.png`, import.meta.url));
const NIGHT = '#12303D';
const GLASS = ['#CFE8F1', '#B7DAE7', '#9FCBDC'];
const CHALK = '#FF9A5C';

/** Three by two panes, leaning like a roof. The last one is only a frame. */
function roof({ glass, frame, gap = 26, stroke = 30 }) {
  const [w, h] = [188, 262];
  const panes = [0, 1].flatMap((row) =>
    [0, 1, 2].map((col) => {
      const [x, y] = [col * (w + gap), row * (h + gap)];
      if (row === 1 && col === 2) {
        const s = stroke / 2;
        return `<rect x="${x + s}" y="${y + s}" width="${w - stroke}" height="${h - stroke}" rx="8" fill="none" stroke="${frame}" stroke-width="${stroke}"/>`;
      }
      const lines = [1, 2]
        .map(
          (i) =>
            `<path d="M${x + 14} ${y + (h * i) / 3} H${x + w - 14}" stroke="${NIGHT}" stroke-opacity=".28" stroke-width="6"/>`,
        )
        .join('');
      const fill = Array.isArray(glass) ? glass[(row + col) % glass.length] : glass;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}"/>${Array.isArray(glass) ? lines : ''}`;
    }),
  );
  const [width, height] = [3 * w + 2 * gap, 2 * h + gap];
  return { width, height, body: panes.join('') };
}
function picture(size, scale, art, ground = '') {
  const { width, height, body } = roof(art);
  // Slanted to the right going up, and then centred again.
  const lean = Math.tan((-12 * Math.PI) / 180);
  const shift = -(height / 2) * lean;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${ground}<g transform="translate(512 512) scale(${scale}) translate(${-width / 2 + shift} ${-height / 2}) skewX(-12)">${body}</g></svg>`,
  );
}
const color = { glass: GLASS, frame: CHALK };
const save = (svg, name) => sharp(svg).png({ compressionLevel: 9 }).toFile(out(name));

await sharp(picture(1024, 1.12, color, `<rect width="1024" height="1024" fill="${NIGHT}"/>`))
  .flatten({ background: NIGHT })
  .png({ compressionLevel: 9 })
  .toFile(out('icon'));
// Android may cut off everything outside the middle two thirds.
await save(picture(1024, 0.72, color), 'icon-adaptive-foreground');
// The status bar takes the shape only, in white.
await save(
  picture(96, 1.3, { glass: '#fff', frame: '#fff', gap: 44, stroke: 40 }),
  'notification-icon',
);
console.log('icons drawn');
