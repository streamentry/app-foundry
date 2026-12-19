// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver and others) which pages changed, so they recrawl them
// soon instead of whenever they next visit. Run after a deploy, from the repo root: npm run site:indexnow
//
// The key is public by design: search engines fetch it from the key file to confirm the site owns the submission.
// Because the key file lives under /apps/, IndexNow accepts URLs under /apps/ only. With no arguments the script
// submits every URL in the live sitemap; pass paths such as /gridwell/ to submit just those pages.
import { readdirSync, readFileSync } from 'node:fs';

const ORIGIN = 'https://runlumi.app';
const BASE = `${ORIGIN}/apps`;
const keyFile = readdirSync('site/public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file (32 hex characters + .txt) in site/public/');
const key = readFileSync(`site/public/${keyFile}`, 'utf8').trim();

const paths = process.argv.slice(2);
let urlList;
if (paths.length) {
  urlList = paths.map((p) => `${BASE}/${p.replace(/^\/+/, '')}`);
} else {
  const res = await fetch(`${BASE}/sitemap.xml`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`sitemap: HTTP ${res.status}`);
  urlList = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((u) => !/\.(png|webp|jpg)$/.test(u));
}

const keyCheck = await fetch(`${BASE}/${keyFile}`, { signal: AbortSignal.timeout(20_000) });
if (!keyCheck.ok || (await keyCheck.text()).trim() !== key) {
  throw new Error(`The key file is not live at ${BASE}/${keyFile}. Deploy the site first.`);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'runlumi.app', key, keyLocation: `${BASE}/${keyFile}`, urlList }),
  signal: AbortSignal.timeout(30_000),
});
// 200 means accepted, 202 means accepted while the key is still being validated.
if (res.status !== 200 && res.status !== 202) {
  throw new Error(`IndexNow: HTTP ${res.status} ${await res.text()}`);
}
console.log(`IndexNow: submitted ${urlList.length} URLs (HTTP ${res.status})`);
