// Refreshes site/src/data/play-state.json: which apps have a public Google Play page. Needs no credentials.
// Run from the repo root: npm run site:play
//
// The site links Google Play only for apps this file lists as live. A 404 means the app is not public there. Any
// other failure is retried and then stops the run, so a network problem never turns into a wrong "not live". An app
// that was live and now is not stops the run too; pass --accept-drops if it really was taken down.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const TIMEOUT_MS = 20_000;
const ATTEMPTS = 3;
const BATCH = 6;
const STATE_FILE = 'site/src/data/play-state.json';
const USER_AGENT = 'Mozilla/5.0 (compatible; runlumi-site-check/1.0)';

const listingUrl = (packageName) =>
  `https://play.google.com/store/apps/details?id=${encodeURIComponent(packageName)}`;

const isLive = async (packageName) => {
  const url = `${listingUrl(packageName)}&hl=en_US&gl=US`;
  for (let attempt = 1; ; attempt += 1) {
    let failure;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await res.body?.cancel();
      if (res.status === 200) return true;
      if (res.status === 404) return false;
      failure = `HTTP ${res.status}`;
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    if (attempt >= ATTEMPTS) throw new Error(`${url}: ${failure}`);
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
};

const catalog = JSON.parse(readFileSync('site/src/data/catalog.json', 'utf8'));
const previous = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')).live : {};

const live = {};
for (let i = 0; i < catalog.length; i += BATCH) {
  const batch = catalog.slice(i, i + BATCH);
  const results = await Promise.all(batch.map((a) => isLive(a.bundleId)));
  batch.forEach((a, n) => {
    if (results[n]) live[a.id] = listingUrl(a.bundleId);
  });
}

const dropped = Object.keys(previous).filter((id) => !live[id]);
if (dropped.length && !process.argv.includes('--accept-drops')) {
  console.error(
    `Live before and not found now: ${dropped.join(', ')}. Nothing written. Rerun later, or pass --accept-drops.`,
  );
  process.exit(1);
}
const state = { checked: new Date().toISOString().slice(0, 10), live };
writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state, null, 2) + '\n');
renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
console.log(`Google Play: ${Object.keys(live).length} of ${catalog.length} apps are live`);
