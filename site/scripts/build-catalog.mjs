// Builds site/src/data/catalog.json, icons and social cards from each app's own store config.
// Run from the repo root: npm run site:catalog. Needs no secrets (review-contact env vars are dummies).
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
process.env.ASC_REVIEW_FIRST_NAME ??= 'x'; process.env.ASC_REVIEW_LAST_NAME ??= 'x'; process.env.ASC_REVIEW_PHONE ??= '+10000000000';
const state = JSON.parse(readFileSync('site/src/data/store-state.json', 'utf8'));
const ids = readdirSync('site/src/pages', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const CATEGORY = { PRODUCTIVITY: 'Productivity', LIFESTYLE: 'Lifestyle', UTILITIES: 'Utilities', BUSINESS: 'Business', TRAVEL: 'Travel', EDUCATION: 'Education', FINANCE: 'Finance', HEALTH_AND_FITNESS: 'Health & Fitness', SPORTS: 'Sports', GAMES: 'Games', ENTERTAINMENT: 'Entertainment' };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); const f = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const catalog = [];
for (const id of ids) {
  const dir = `apps/${id}`;
  if (!existsSync(`${dir}/store.config.js`)) continue;
  const a = require(`../../${dir}/store.config.js`).apple;
  const info = a.info['en-US'];
  const expo = JSON.parse(readFileSync(`${dir}/app.json`, 'utf8')).expo;
  const eas = existsSync(`${dir}/eas.json`) ? JSON.parse(readFileSync(`${dir}/eas.json`, 'utf8')) : {};
  const ascAppId = eas.submit?.production?.ios?.ascAppId ?? null;
  const first = Array.isArray(a.categories[0]) ? a.categories[0][0] : a.categories[0];
  const name = expo.name;
  const title = info.title;
  const name2 = title.includes(':') ? title.split(':').map((s) => s.trim()).find((s) => s.toLowerCase() !== name.toLowerCase()) ?? title : title;
  catalog.push({
    id, name, title, tagline: info.subtitle, descriptionShort: info.promoText ?? info.subtitle, description: info.description,
    keywords: info.keywords, category: CATEGORY[first] ?? 'Productivity', descriptor: name2, ascAppId, bundleId: expo.ios.bundleIdentifier,
    live: state[id]?.state === 'READY_FOR_SALE', color: expo.backgroundColor ?? '#F4F6F9',
  });
  const icon = `${dir}/assets/icon.png`;
  if (existsSync(icon)) {
    const bg = expo.android?.adaptiveIcon?.backgroundColor ?? expo.backgroundColor ?? '#F4F6F9';
    await sharp(icon).resize(256, 256).png({ compressionLevel: 9 }).toFile(`site/public/icons/${id}.png`);
    const light = lum(bg) > 0.4; const ink = light ? '#14213D' : '#FFFFFF'; const sub = light ? '#44506B' : '#DCE3F0';
    const desc = name2 && name2.toLowerCase() !== name.toLowerCase() ? name2 : '';
    const T = (y, size, weight, fill, text) => `<text x="520" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${T(desc ? 270 : 300, 92, 700, ink, name)}${desc ? T(340, 44, 600, ink, desc) : ''}${T(desc ? 410 : 380, 32, 400, sub, info.subtitle)}${T(560, 26, 400, sub, 'Tini Apps · runlumi.app/apps')}</svg>`;
    const ic = await sharp(icon).resize(340, 340).png().toBuffer();
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: bg } }).composite([{ input: ic, left: 120, top: 145 }, { input: Buffer.from(svg) }]).png({ compressionLevel: 9 }).toFile(`site/public/og/${id}.png`);
  }
}
await sharp('site/public/favicon.svg').resize(180, 180).png().toFile('site/public/apple-touch-icon.png');
{
  const W = (y, size, weight, fill, text) => `<text x="600" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${text}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#f4f6f9"/>${W(300, 120, 700, '#15263b', 'Tini Apps')}${W(380, 38, 400, '#44506b', 'Small offline apps for iPhone and Android')}${W(440, 30, 400, '#5c6878', 'No ads. No account. No tracking.')}${W(560, 26, 400, '#5c6878', 'runlumi.app/apps')}</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile('site/public/og/tini-apps.png');
}
writeFileSync('site/src/data/catalog.json', JSON.stringify(catalog, null, 2) + '\n');
console.log(`catalog: ${catalog.length} apps, ${catalog.filter((c) => c.live).length} live`);
