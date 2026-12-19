#!/usr/bin/env node
// For each Tini app on runlumi.app/apps: where it ranks in App Store search for
// its primary query, and what the other top listings say about themselves.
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
const OTHERS = 5;
const DELAY_MS = 3000; // Apple throttles at roughly 20 requests a minute.
const RETRY_MS = 60000; // A throttled client is blocked for about a minute.
const ATTEMPTS = 4;

const NONE_ADS =
  /\b(no|without|zero|never any) ads\b|\bad[- ]free\b|\bfree (of|from) ads\b|\bno advert/i;
const ADS = /\bads\b|\badverts?\b|\badvertising\b|\bad-supported\b/i;
const NONE_ACCOUNT =
  /\bno (account|sign[- ]?ups?|sign[- ]?ins?|log[- ]?ins?|registration)\b|\bwithout (an |any )?(account|sign[- ]?up|login|registration)\b|\bno need to (create|make|open) an account\b/i;
const ACCOUNT =
  /\b(sign[- ]?in|sign[- ]?up|log[- ]?in to|login|create an account|your account|account required|registration required)\b/i;
const NONE_PAID =
  /\bno (subscriptions?|in-app purchases?|premium|paywalls?|upsells?)\b|\bwithout (a |any )?(subscription|paywall)\b/i;
const PAID =
  /\b(subscription|subscribe|premium|pro version|upgrade to pro|unlock|free trial|in-app purchase|per (week|month|year))\b/i;
const OFFLINE = /\boffline\b|\bwithout (an )?internet\b|\bno internet\b/i;

/**
 * What a listing's own text says about ads, accounts, paid tiers and offline
 * use. An explicit "none" claim anywhere wins over a mention elsewhere.
 */
export function listingFlags(text = '') {
  const tri = (none, some) => (none.test(text) ? 'says none' : some.test(text) ? 'mentions' : '');
  return {
    ads: tri(NONE_ADS, ADS),
    account: tri(NONE_ACCOUNT, ACCOUNT),
    paid: tri(NONE_PAID, PAID),
    offline: OFFLINE.test(text) ? 'mentions' : '',
  };
}

/** 1-based position of trackId in search results, or null when absent. */
export function rankOf(results, trackId) {
  const i = results.findIndex((r) => String(r.trackId) === String(trackId));
  return i === -1 ? null : i + 1;
}

/** Public listing facts for one search result. */
export function listingRow(r, country = 'us') {
  return {
    name: r.trackName,
    id: r.trackId,
    url: `https://apps.apple.com/${country}/app/id${r.trackId}`,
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

/**
 * Rank, own listing and the top results from other sellers for one app.
 * `ownRatings` comes from store facts, so it is known even when the app is
 * outside the search results.
 */
export function summarize(
  app,
  results,
  { ownId = null, ownSeller = null, ownRatings = null, ownName = null, country = 'us' } = {},
) {
  const own = ownId ? results.find((r) => String(r.trackId) === String(ownId)) : null;
  const others = results
    .filter((r) => !sameSeller(r.sellerName, ownSeller))
    .slice(0, OTHERS)
    .map((r) => listingRow(r, country));
  return {
    id: app.id,
    query: app.primaryQuery,
    live: Boolean(ownId),
    rank: ownId ? rankOf(results, ownId) : null,
    ownName: ownId ? (own?.trackName ?? ownName) : null,
    ownRatings: ownId ? (own ? (own.userRatingCount ?? 0) : ownRatings) : null,
    own: own ? listingRow(own, country) : null,
    others,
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

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Results of one API call; throws rather than returning an empty list on a bad reply. */
function fetchResults(url, label, { mustFind = false } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const body = execFileSync('curl', ['-sf', '--max-time', '30', url], {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      });
      const { results } = JSON.parse(body);
      if (!Array.isArray(results)) throw new Error('reply has no results array');
      if (mustFind && results.length === 0) throw new Error('no results');
      return results;
    } catch (error) {
      lastError = error;
      if (attempt < ATTEMPTS) sleep(RETRY_MS);
    }
  }
  throw new Error(`${label} failed: ${lastError.message}`);
}

function search(term, country, options) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&country=${country}&limit=${SEARCH_LIMIT}`;
  return fetchResults(url, `Search for "${term}"`, options);
}

/** Store names of our live apps, so the scan records them even when unranked. */
function lookupNames(ids, country) {
  if (ids.length === 0) return new Map();
  const url = `https://itunes.apple.com/lookup?id=${ids.join(',')}&country=${country}`;
  const results = fetchResults(url, 'Lookup of our apps', { mustFind: true });
  return new Map(results.map((r) => [String(r.trackId), r.trackName]));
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
      const ownId = fact?.storeUrl?.match(/\/id(\d+)/)?.[1] ?? null;
      return {
        app,
        ownId,
        ownSeller: fact?.seller ?? publisher,
        ownRatings: fact?.ratingCount ?? null,
      };
    });
}

const cell = (v) =>
  v === '' || v === null || v === undefined
    ? '-'
    : String(v).replace(/\s+/g, ' ').replace(/\|/g, '/').replace(/[[\]]/g, '');
const stars = (r) =>
  r.ratings ? `${r.rating === null ? '?' : r.rating.toFixed(1)} (${r.ratings})` : '0';

export function toMarkdown(rows, { country, date, total = rows.length }) {
  const live = rows.filter((r) => r.live);
  const top = live.filter((r) => r.rank === 1).length;
  const inTen = live.filter((r) => r.rank && r.rank <= 10).length;
  const out = [
    `# Tini Apps competitor scan (${date})`,
    '',
    `Generated by \`npm run market:scan\` from the public iTunes Search API (${country.toUpperCase()} store), one search per app with the primary query from \`site/src/content/apps/<id>.json\`. Rank is the app's position in the first ${SEARCH_LIMIT} results; "-" means not in them. "Other results" are the top ${OTHERS} results from other sellers. They are what the search returns, not a judged list of direct competitors: some are off-topic.`,
    '',
    'Limits: the API order approximates, but is not identical to, the App Store app\'s search order. Listing text is developer-written. "says none" and "mentions" only report what a listing\'s description says about ads, accounts, paid tiers and offline use; an explicit "none" anywhere in the text wins, and a blank means it says nothing. Privacy labels and in-app purchase prices are not in the API. No app was installed or tested, so nothing here measures task performance.',
    '',
    ...(rows.length < total
      ? [`**Incomplete run: ${rows.length} of ${total} apps scanned.**`, '']
      : []),
    `Live apps: ${live.length} of ${rows.length}. Ranked first for their own query: ${top}. In the top ten: ${inTen}.`,
    '',
    '| App | Query | Rank | Own ratings | Top other result (ratings) | Other results mentioning ads / paid tier |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const r of rows) {
    const first = r.others[0];
    const ads = r.others.filter((c) => c.ads === 'mentions').length;
    const paid = r.others.filter((c) => c.paid === 'mentions').length;
    out.push(
      `| ${cell(r.id)} | ${cell(r.query)} | ${r.live ? cell(r.rank) : 'not live'} | ${r.live ? cell(r.ownRatings) : '-'} | ${first ? `${cell(first.name)} (${first.ratings})` : '-'} | ${ads} / ${paid} of ${r.others.length} |`,
    );
  }
  for (const r of rows) {
    out.push('', `## ${cell(r.id)}: "${cell(r.query)}"`, '');
    out.push(
      r.live
        ? `Rank: ${cell(r.rank)} of ${SEARCH_LIMIT}. Store name: "${cell(r.ownName)}".`
        : 'Not live on the App Store yet.',
      '',
    );
    out.push(
      '| Listing | Price | Rating | Size MB | Updated | Languages | Ads | Account | Paid tier | Offline |',
    );
    out.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    const lines = r.own ? [{ ...r.own, name: `${r.own.name} (ours)` }, ...r.others] : r.others;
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
  const date = new Date().toISOString().slice(0, 10);
  const names = lookupNames(apps.map((a) => a.ownId).filter(Boolean), args.country);
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  // Written after every app, so a late failure keeps the results so far.
  const save = (rows) => {
    const complete = rows.length === apps.length;
    fs.writeFileSync(
      `${args.out}.json`,
      `${JSON.stringify({ date, country: args.country, complete, rows }, null, 2)}\n`,
    );
    fs.writeFileSync(
      `${args.out}.md`,
      toMarkdown(rows, { country: args.country, date, total: apps.length }),
    );
  };
  const rows = [];
  for (const { app, ...own } of apps) {
    sleep(DELAY_MS);
    const results = search(app.primaryQuery, args.country, { mustFind: Boolean(own.ownId) });
    const ownName = own.ownId ? (names.get(own.ownId) ?? null) : null;
    const row = summarize(app, results, { ...own, ownName, country: args.country });
    rows.push(row);
    save(rows);
    console.log(`${app.id}: rank ${row.live ? (row.rank ?? `>${SEARCH_LIMIT}`) : 'not live'}`);
  }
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
