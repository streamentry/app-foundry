// Refreshes site/src/data/store-facts.json and the screenshots under site/public/shots/ from the public App Store
// lookup API. Needs no credentials. Run from the repo root: npm run site:facts
//
// Nothing is replaced until every download has succeeded: screenshots are staged outside public/ and swapped in at
// the end, and the JSON is written to a temporary file and renamed. An app that the lookup does not return keeps its
// previous facts, with a warning, because a lookup can drop an app for a while. Pass --prune to remove those apps,
// for example after an app is taken off sale.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SHOT_WIDTH = 460;
const MAX_SHOTS = 5;
const TIMEOUT_MS = 20_000;
const FACTS_FILE = 'site/src/data/store-facts.json';
const SHOTS_DIR = 'site/public/shots';
const STAGING_DIR = 'site/.store-facts-staging';
const prune = process.argv.includes('--prune');

/** Fetches with a timeout and one retry, and fails on a non-2xx status. */
const get = async (url) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (error) {
      if (attempt >= 2)
        throw new Error(`${url}: ${error instanceof Error ? error.message : error}`);
    }
  }
};

/** Reads the pixel size from a WebP file header (lossy VP8, lossless VP8L or extended VP8X). */
const webpSize = (buf) => {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('not a WebP image');
  }
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X')
    return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  throw new Error(`unknown WebP chunk ${chunk}`);
};

/** Asks the image CDN for a WebP of the same screenshot at the width the site shows. */
const sized = (url) => url.replace(/\/[^/]+$/, `/${SHOT_WIDTH}x0w.webp`);

const catalog = JSON.parse(readFileSync('site/src/data/catalog.json', 'utf8'));
const previous = existsSync(FACTS_FILE) ? JSON.parse(readFileSync(FACTS_FILE, 'utf8')) : {};
const withIds = catalog.filter((a) => a.ascAppId);
const languageName = new Intl.DisplayNames(['en'], { type: 'language' });

const lookup = await (
  await get(
    `https://itunes.apple.com/lookup?country=us&entity=software&id=${withIds.map((a) => a.ascAppId).join(',')}`,
  )
).json();
if (!Array.isArray(lookup.results)) throw new Error('App Store lookup returned no results array');

rmSync(STAGING_DIR, { recursive: true, force: true });
const facts = {};
const refreshed = [];
try {
  for (const app of withIds) {
    const r = lookup.results.find((x) => String(x.trackId) === app.ascAppId);
    if (!r) {
      if (previous[app.id] && !prune) {
        console.warn(
          `${app.id}: missing from the lookup, keeping its previous facts (pass --prune to remove)`,
        );
        facts[app.id] = previous[app.id];
      }
      continue;
    }
    const stage = join(STAGING_DIR, app.id);
    mkdirSync(stage, { recursive: true });
    const shots = [];
    for (const [i, url] of (r.screenshotUrls ?? []).slice(0, MAX_SHOTS).entries()) {
      const buf = Buffer.from(await (await get(sized(url))).arrayBuffer());
      const { width, height } = webpSize(buf);
      writeFileSync(join(stage, `${i + 1}.webp`), buf);
      shots.push({ src: `/shots/${app.id}/${i + 1}.webp`, width, height });
    }
    const codes = [...new Set((r.languageCodesISO2A ?? []).map((c) => c.toLowerCase()))].sort();
    facts[app.id] = {
      storeUrl: `https://apps.apple.com/us/app/id${r.trackId}`,
      version: r.version,
      released: String(r.releaseDate).slice(0, 10),
      updated: String(r.currentVersionReleaseDate).slice(0, 10),
      sizeBytes: Number(r.fileSizeBytes),
      minimumOs: r.minimumOsVersion,
      iPad: (r.ipadScreenshotUrls ?? []).length > 0 || (r.features ?? []).includes('iosUniversal'),
      languages: [...new Set(codes.map((c) => languageName.of(c)))].sort(),
      languageCodes: codes,
      price: r.price,
      ratingCount: r.userRatingCount ?? 0,
      contentRating: r.trackContentRating,
      seller: r.artistName,
      developerUrl: String(r.artistViewUrl).split('?')[0],
      shots,
    };
    refreshed.push(app.id);
    console.log(`${app.id}: v${r.version}, ${shots.length} screenshots`);
  }

  // Every download succeeded: swap the staged screenshots in, drop pruned apps' folders, then write the facts.
  for (const id of refreshed) {
    rmSync(join(SHOTS_DIR, id), { recursive: true, force: true });
    mkdirSync(SHOTS_DIR, { recursive: true });
    renameSync(join(STAGING_DIR, id), join(SHOTS_DIR, id));
  }
  for (const id of Object.keys(previous))
    if (!facts[id]) rmSync(join(SHOTS_DIR, id), { recursive: true, force: true });
  const tmp = join(dirname(FACTS_FILE), `.store-facts.${process.pid}.json`);
  writeFileSync(tmp, JSON.stringify(facts, null, 2) + '\n');
  renameSync(tmp, FACTS_FILE);
} finally {
  rmSync(STAGING_DIR, { recursive: true, force: true });
}
console.log(
  `store facts: ${Object.keys(facts).length} of ${withIds.length} apps (${refreshed.length} refreshed)`,
);
