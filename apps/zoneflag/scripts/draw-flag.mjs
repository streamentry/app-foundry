/**
 * Draws all pictures that come with Zoneflag: a marking flag in a mown lawn for the icons, and a front yard for the store
 * screenshots. Our own drawing, nothing traced or bought. Run: npm run art -w @foundry/zoneflag
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const place = (path) => fileURLToPath(new URL(path, import.meta.url));
const [GRASS, MOWN, CLOTH, INK, CHALK] = ['#2F6B43', '#3B7D50', '#F28C28', '#14110C', '#FFFFFF'];
const svg = (w, h, inside) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inside}</svg>`,
  );

/** A wire flag with a 3 on it. Its foot stands at 0,0; it is 620 high. */
const flag = (cloth, wire, digit) => `
  <path d="M0 0V-610" stroke="${wire}" stroke-width="26" stroke-linecap="round"/>
  <path d="M0 -620H330Q352 -620 346 -598L322 -470L346 -342Q352 -320 330 -320H0Z" fill="${cloth}"/>
  <path d="M112 -560H222L160 -492A62 62 0 1 1 104 -400" fill="none" stroke="${digit}" stroke-width="40"
    stroke-linecap="round" stroke-linejoin="round"/>`;
const lawn = (w, h) => `<rect width="${w}" height="${h}" fill="${GRASS}"/>
  <path d="M${w * 0.16} ${h}L${w * 0.4} 0H${w * 0.62}L${w * 0.52} ${h}Z" fill="${MOWN}"/>
  <path d="M${w * 0.88} ${h}L${w * 0.84} 0H${w}V${h}Z" fill="${MOWN}"/>`;
const hole = '<ellipse cx="0" cy="6" rx="96" ry="26" fill="#1E4A2D"/>';

const png = (image, path) => image.png({ compressionLevel: 9 }).toFile(place(path));
const icon = svg(
  1024,
  1024,
  `${lawn(1024, 1024)}<g transform="translate(366 850) scale(1.13)">${hole}${flag(CLOTH, CHALK, INK)}</g>`,
);
await png(sharp(icon).flatten({ background: GRASS }), '../assets/icon.png');
await png(
  // Android may cut away the outer third.
  sharp(
    svg(1024, 1024, `<g transform="translate(406 742) scale(.76)">${flag(CLOTH, CHALK, INK)}</g>`),
  ),
  '../assets/icon-adaptive-foreground.png',
);
await png(
  sharp(
    svg(
      96,
      96,
      `<g transform="translate(26 88) scale(.132)"><path d="M0 0V-610" stroke="${CHALK}" stroke-width="56" stroke-linecap="round"/><path d="M0 -620H400L350 -470L400 -320H0Z" fill="${CHALK}"/></g>`,
    ),
  ),
  '../assets/notification-icon.png',
);

/** A house, a hedge, a lawn with stripes, a walk, a drive, a maple. Upright, like a phone. */
const yard = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9CC4DE"/><stop offset="1" stop-color="#E4EEF0"/></linearGradient>
    <linearGradient id="turf" x2="0" y2="1"><stop stop-color="#6E9A55"/><stop offset="1" stop-color="#477A3B"/></linearGradient>
  </defs>
  <rect width="1200" height="1600" fill="url(#sky)"/>
  <path d="M0 700Q160 560 330 640T700 590T1200 650V960H0Z" fill="#7E9F86"/>
  <path d="M150 560L520 330L900 560Z" fill="#6B4B3E"/>
  <rect x="190" y="560" width="670" height="350" fill="#E9E1D0"/>
  <path d="M860 640L1040 560L1200 640V910H860Z" fill="#DCD2BE"/>
  <rect x="920" y="700" width="240" height="210" fill="#B9B4A8"/>
  <path d="M920 750H1160M920 800H1160M920 850H1160" stroke="#9C978B" stroke-width="5"/>
  <g fill="#51697A" stroke="#FFF" stroke-width="12">
    <rect x="250" y="640" width="130" height="130"/><rect x="660" y="640" width="130" height="130"/>
  </g>
  <rect x="470" y="660" width="110" height="250" fill="#7A2F26"/><circle cx="560" cy="790" r="8" fill="#E9C46A"/>
  <rect y="900" width="1200" height="700" fill="url(#turf)"/>
  <g fill="#FFFFFF" opacity=".08">
    <path d="M0 1600L120 900H220L160 1600Z"/><path d="M330 1600L320 900H410L470 1600Z"/>
    <path d="M640 1600L500 900H590L790 1600Z"/>
  </g>
  <path d="M880 900H1180L1200 940V1600H930Z" fill="#C9C5BC"/>
  <path d="M470 910H585L650 1130Q700 1300 940 1330L934 1410Q620 1390 560 1170Z" fill="#D8D2C4"/>
  <rect y="1500" width="1200" height="100" fill="#D2CEC4"/><path d="M0 1500H1200" stroke="#A9A59A" stroke-width="6"/>
  <g fill="#3D6A38">
    <circle cx="60" cy="900" r="62"/><circle cx="150" cy="905" r="55"/><circle cx="235" cy="908" r="50"/>
    <circle cx="320" cy="912" r="44"/><circle cx="400" cy="915" r="40"/>
  </g>
  <g fill="#C65B7C"><circle cx="90" cy="885" r="11"/><circle cx="170" cy="880" r="10"/><circle cx="255" cy="890" r="10"/></g>
  <path d="M745 1200V900" stroke="#5A4030" stroke-width="34"/>
  <ellipse cx="745" cy="1205" rx="96" ry="26" fill="#6B4A35"/>
  <g fill="#B5532B"><circle cx="745" cy="800" r="130"/><circle cx="650" cy="870" r="86"/><circle cx="842" cy="866" r="90"/></g>
  <g fill="#D07A3A" opacity=".7"><circle cx="715" cy="760" r="60"/><circle cx="820" cy="830" r="44"/></g>`;
await sharp(svg(1200, 1600, yard))
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(place('../assets/demo-front-yard.jpg'));

await png(sharp(icon).resize(256), '../../../site/public/icons/zoneflag.png');
const words = (y, size, weight, text) =>
  `<text x="520" y="${y}" font-family="Helvetica Neue, Helvetica, Arial" font-size="${size}" font-weight="${weight}" fill="${CHALK}">${text}</text>`;
await png(
  sharp(
    svg(
      1200,
      630,
      `<rect width="1200" height="630" fill="${GRASS}"/><path d="M60 630L250 0H480L400 630Z" fill="${MOWN}"/><path d="M1010 630L1000 0H1200V630Z" fill="${MOWN}"/><g transform="translate(150 570) scale(.82)">${hole}${flag(CLOTH, CHALK, INK)}</g>${words(280, 104, 800, 'Zoneflag')}${words(356, 40, 500, 'Which station waters what,')}${words(408, 40, 500, 'and where the valve box is.')}`,
    ),
  ),
  '../../../site/public/og/zoneflag.png',
);
console.log('pictures drawn');
