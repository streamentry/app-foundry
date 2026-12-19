#!/usr/bin/env node
// For each Tini app on runlumi.app/apps: where it ranks in App Store search for
// its primary query, and what the top competing listings say about themselves.
// Usage: node scripts/competitor-scan.mjs [--country us] [--out docs/research/<name>]
// Writes <out>.json and <out>.md. Uses curl (not fetch) so it works behind the
// sandbox's HTTP proxy. Listing text is developer-written: the flags below are
// hints about what a listing says, not proof of how an app behaves.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'site/src/content/apps');
const FACTS_FILE = path.join(ROOT, 'site/src/data/store-facts.json');
const SEARCH_LIMIT = 25;
const COMPETITORS = 5;
const DELAY_MS = 3000; // Apple throttles at roughly 20 requests a minute.

const NONE_ADS = /\b(no|without|zero|never any) ads\b|\bad[- ]free\b|\bno advert/i;
const ADS = /\bads\b|\badvert|\bbanner ad|\bremove ads\b/i;
const NONE_ACCOUNT =
  /\bno (account|sign[- ]?ups?|sign[- ]?ins?|log[- ]?ins?|registration)\b|\bwithout (an |any )?(account|sign[- ]?up|login)\b/i;
const ACCOUNT = /\b(sign[- ]?in|sign[- ]?up|log[- ]?in|create an account|your account|register)\b/i;
const PAID =
  /\b(subscription|subscribe|premium|pro version|upgrade to pro|unlock|free trial|in-app purchase|per (week|month|year))\b/i;
const OFFLINE = /\boffline\b|\bwithout (an )?internet\b|\bno internet\b/i;

/** What a listing's own text says about ads, accounts, paid tiers and offline use. */
export function listingFlags(text = '') {
  const tri = (none, some) => (none.test(text) ? 'says none' : some.test(text) ? 'mentions' : '');
  return {
    ads: tri(NONE_ADS, ADS),
    account: tri(NONE_ACCOUNT, ACCOUNT),
    paid: PAID.test(text) ? 'mentions' : '',
    offline: OFFLINE.test(text) ? 'mentions' : '',
  };
}

/** 1-based position of trackId in search results, or null when absent. */
export function rankOf(results, trackId) {
  const i = results.findIndex((r) => String(r.trackId) === String(trackId));
  return i === -1 ? null : i + 1;
}

/** Public listing facts for one search result. */
export function listingRow(r) {
  return {
    name: r.trackName,
    id: r.trackId,
    url: `https://apps.apple.com/us/app/id${r.trackId}`,
    seller: r.sellerName,
    price: r.price ?? 0,
    rating: r.averageUserRating ?? null,
    ratings: r.userRatingCount ?? 0,
    sizeMb: r.fileSizeBytes ? Math.round(Number(r.fileSizeBytes) / 1e5) / 10 : null,
    updated: (r.currentVersionReleaseDate ?? '').slice(0, 10),
    languages: (r.languageCodesISO2A ?? []).length,
    ...listingFlags(r.description),
  };
}

const sameSeller = (a, b) => Boolean(a && b) && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Rank, own listing and top competitors (other sellers only) for one app. */
export function summarize(app, results, ownId, ownSeller) {
  const own = ownId ? results.find((r) => String(r.trackId) === String(ownId)) : null;
  const competitors = results
    .filter((r) => !sameSeller(r.sellerName, ownSeller))
    .slice(0, COMPETITORS)
    .map(listingRow);
  return {
    id: app.id,
    query: app.primaryQuery,
    live: Boolean(ownId),
    rank: ownId ? rankOf(results, ownId) : null,
    own: own ? listingRow(own) : null,
    competitors,
  };
}

function parseArgs(argv) {
  const date = new Date().toISOString().slice(0, 10);
  const args = {
    country: 'us',
    out: path.join(ROOT, `docs/research/${date}-tini-apps-competitor-scan`),
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--country') args.country = argv[++i];
    else if (argv[i] === '--out') args.out = path.resolve(argv[++i]);
  }
  if (!/^[a-z]{2}$/.test(args.country)) throw new Error(`Invalid country code: ${args.country}`);
  return args;
}

function search(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&country=${country}&limit=${SEARCH_LIMIT}`;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const body = execFileSync('curl', ['-sf', '--max-time', '20', url], { encoding: 'utf8' });
      return JSON.parse(body).results ?? [];
    } catch (error) {
      if (attempt === 3) throw new Error(`Search failed for "${term}": ${error.message}`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10000);
    }
  }
  return [];
}

function loadApps() {
  const facts = JSON.parse(fs.readFileSync(FACTS_FILE, 'utf8'));
  // Every Tini app has the same publisher, so apps not yet live use it too.
  const publisher = Object.values(facts).find((f) => f.seller)?.seller ?? null;
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => {
      const app = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8'));
      if (!app.id || !app.primaryQuery) throw new Error(`${f}: missing id or primaryQuery`);
      const fact = facts[app.id];
      const ownId = fact?.storeUrl?.match(/id(\d+)/)?.[1] ?? null;
      return { app, ownId, ownSeller: fact?.seller ?? publisher };
    });
}

const cell = (v) =>
  v === '' || v === null || v === undefined ? '-' : String(v).replace(/\|/g, '/');
const stars = (r) => (r.ratings ? `${r.rating?.toFixed(1)} (${r.ratings})` : '0');

export function toMarkdown(rows, { country, date }) {
  const live = rows.filter((r) => r.live);
  const top = live.filter((r) => r.rank === 1).length;
  const inTen = live.filter((r) => r.rank && r.rank <= 10).length;
  const out = [
    `# Tini Apps competitor scan (${date})`,
    '',
    `Generated by \`npm run market:scan\` from the public iTunes Search API (${country.toUpperCase()} store), one search per app with the primary query from \`site/src/content/apps/<id>.json\`. Rank is the app's position in the first ${SEARCH_LIMIT} results; "-" means not in them. Competitors are the top ${COMPETITORS} results from other sellers.`,
    '',
    'Limits: the API order approximates, but is not identical to, the App Store app\'s search order. Listing text is developer-written. "says none" and "mentions" only report what a listing\'s description says about ads, accounts, paid tiers and offline use; a blank means it says nothing. Privacy labels and in-app purchase prices are not in the API. No app was installed or tested, so nothing here measures task performance.',
    '',
    `Live apps: ${live.length} of ${rows.length}. Ranked first for their own query: ${top}. In the top ten: ${inTen}.`,
    '',
    '| App | Query | Rank | Own ratings | Leader (ratings) | Leaders mentioning ads / paid tier |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const r of rows) {
    const lead = r.competitors[0];
    const ads = r.competitors.filter((c) => c.ads === 'mentions').length;
    const paid = r.competitors.filter((c) => c.paid === 'mentions').length;
    out.push(
      `| ${r.id} | ${cell(r.query)} | ${r.live ? cell(r.rank) : 'not live'} | ${r.own ? stars(r.own) : '-'} | ${lead ? `${cell(lead.name)} (${lead.ratings})` : '-'} | ${ads} / ${paid} of ${r.competitors.length} |`,
    );
  }
  for (const r of rows) {
    out.push('', `## ${r.id}: "${r.query}"`, '');
    out.push(
      r.live ? `Rank: ${cell(r.rank)} of ${SEARCH_LIMIT}.` : 'Not live on the App Store yet.',
      '',
    );
    out.push(
      '| Listing | Price | Rating | Size MB | Updated | Languages | Ads | Account | Paid tier | Offline |',
    );
    out.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    const lines = r.own
      ? [{ ...r.own, name: `${r.own.name} (ours)` }, ...r.competitors]
      : r.competitors;
    for (const c of lines) {
      out.push(
        `| [${cell(c.name)}](${c.url}) | ${c.price ? `$${c.price}` : 'Free'} | ${stars(c)} | ${cell(c.sizeMb)} | ${cell(c.updated)} | ${c.languages} | ${cell(c.ads)} | ${cell(c.account)} | ${cell(c.paid)} | ${cell(c.offline)} |`,
      );
    }
  }
  return `${out.join('\n')}\n`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const apps = loadApps();
  const rows = [];
  for (const [i, { app, ownId, ownSeller }] of apps.entries()) {
    if (i > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, DELAY_MS);
    const results = search(app.primaryQuery, args.country);
    const row = summarize(app, results, ownId, ownSeller);
    rows.push(row);
    console.log(`${app.id}: rank ${row.live ? (row.rank ?? `>${SEARCH_LIMIT}`) : 'not live'}`);
  }
  const date = new Date().toISOString().slice(0, 10);
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(
    `${args.out}.json`,
    `${JSON.stringify({ date, country: args.country, rows }, null, 2)}\n`,
  );
  fs.writeFileSync(`${args.out}.md`, toMarkdown(rows, { country: args.country, date }));
  console.log(`Wrote ${path.relative(ROOT, args.out)}.{json,md}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
